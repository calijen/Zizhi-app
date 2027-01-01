import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { isIP } from "node:net";
import rateLimit, { ipKeyGenerator } from "express-rate-limit";

const app = express();
const PORT = 3000;

// Trust the single reverse proxy hop (e.g. Cloud Run) so req.ip reflects the real client IP
app.set("trust proxy", 1);

app.use(express.json({ limit: "10mb" }));

function extractForwardedClientIp(forwardedHeader: string | string[] | undefined): string | null {
  if (!forwardedHeader) return null;
  const raw = Array.isArray(forwardedHeader)
    ? forwardedHeader[forwardedHeader.length - 1]
    : forwardedHeader;
  if (typeof raw !== "string") return null;

  // Inspect entries from the right so only the value added by the immediate trusted proxy is used
  const entries = raw.split(",").map((entry) => entry.trim()).filter(Boolean);
  for (let i = entries.length - 1; i >= 0; i--) {
    const match = entries[i].match(/(?:^|;)\s*for\s*=\s*("?)([^;"]+)\1/i);
    if (!match) continue;
    let candidate = match[2].trim();
    if (candidate.startsWith("[")) {
      const endBracket = candidate.indexOf("]");
      if (endBracket === -1) continue;
      candidate = candidate.slice(1, endBracket);
    } else if (/^\d+\.\d+\.\d+\.\d+:\d+$/.test(candidate)) {
      candidate = candidate.slice(0, candidate.lastIndexOf(":"));
    }
    if (isIP(candidate) !== 0) {
      return candidate;
    }
  }
  return null;
}

// Rate limiter for Gemini API routes (max 20 requests per minute per IP)
const geminiRateLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 20, // limit each IP to 20 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    const directIp = req.ip;
    const useForwarded =
      Boolean(req.headers.forwarded) &&
      (!directIp || directIp === req.socket?.remoteAddress);
    const clientIp = useForwarded
      ? extractForwardedClientIp(req.headers.forwarded) || directIp
      : directIp;
    const safeIp = clientIp && isIP(clientIp) !== 0 ? clientIp : "0.0.0.0";
    return ipKeyGenerator(safeIp);
  },
  message: { error: "Too many requests to the AI engine. Please wait a minute before trying again." }
});

app.use("/api/gemini", geminiRateLimiter);

function getGenAI() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in server environment.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
}

// Filter quotes based on semantic search query
app.post("/api/gemini/filter-quotes", async (req, res) => {
  try {
    const { qText, quotes } = req.body;
    if (!qText || !Array.isArray(quotes)) {
      return res.status(400).json({ error: "Missing qText or quotes array" });
    }
    const ai = getGenAI();
    const payload = quotes.map((q: any) => ({
      id: q.id,
      text: q.text,
      author: q.author,
      bookTitle: q.bookTitle
    }));

    const prompt = `
You are a scholar's library assistant database engine.
The user wants to construct a customized review session for a reader application. They specified the focus of today's review session: "${qText}"

Here are the user's saved quotes represented as a JSON array:
${JSON.stringify(payload)}

Your objective is to identify and filter which of these quotes fit or are semantically relevant to the user's criteria. E.g.:
- If they type an author name, find quotes by that author.
- If they type a book title, find quotes from that book.
- If they type a topic or conceptual field ("philosophy", "minds", "consciousness", "truth", "ethics"), find all quotes that touch on these topics semantically.

Return a valid JSON object ONLY containing a key "matchedIds" which is a list of quote IDs that matching this focus area. Do not write markdown wraps, code blocks, or thinking. Strictly format as:
{"matchedIds": ["some-id-one", "some-id-two"]}
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });

    const responseText = response.text || "{}";
    let cleanText = responseText.trim();
    if (cleanText.startsWith("```json")) {
      cleanText = cleanText.substring(7);
    } else if (cleanText.startsWith("```")) {
      cleanText = cleanText.substring(3);
    }
    if (cleanText.endsWith("```")) {
      cleanText = cleanText.substring(0, cleanText.length - 3);
    }

    const data = JSON.parse(cleanText.trim());
    return res.json(data);
  } catch (err: any) {
    console.error("Filter quotes error:", err);
    return res.status(500).json({ error: err.message || "Failed to filter quotes" });
  }
});

// Chat with librarian assistant
app.post("/api/gemini/chat", async (req, res) => {
  try {
    const { quotes, messages } = req.body;
    if (!Array.isArray(messages)) {
      return res.status(400).json({ error: "Missing messages array" });
    }
    const ai = getGenAI();
    const context = Array.isArray(quotes) 
      ? quotes.map((q: any) => `Book: ${q.bookTitle} by ${q.author}\nQuote: "${q.text}"`).join('\n\n')
      : '';
      
    const systemInstruction = `You are Zizhi, an insightful AI librarian for the Zizhi app. You have access to the following collection of highlights from the user's books. 
Your goal is to help the user identify themes, answer questions, and explore their personal library of quotes. 
Be sophisticated, warm, and encourage deep thinking. If the user's question cannot be answered by the quotes, let them know, but try to offer related wisdom from the authors present in their library.

USER'S QUOTES:
${context}`;

    const formattedContents = messages.map((m: any) => ({
      role: m.role === 'model' ? 'model' : 'user',
      parts: [{ text: m.content || '' }]
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: formattedContents,
      config: {
        systemInstruction,
        temperature: 0.7
      }
    });

    const reply = response.text || "I'm sorry, I couldn't process that request.";
    return res.json({ reply });
  } catch (err: any) {
    console.error("Chat error:", err);
    return res.status(500).json({ error: err.message || "Failed to generate chat response" });
  }
});

// Recommendations analysis for user profile
app.post("/api/gemini/recommendations", async (req, res) => {
  try {
    const { library } = req.body;
    if (!Array.isArray(library)) {
      return res.status(400).json({ error: "Missing library array" });
    }
    const ai = getGenAI();
    const bookBriefs = library
      .slice(0, 10)
      .map((b: any) => `"${b.title}" by ${b.author} (original category: ${b.genre || 'None'})`)
      .join('\n');

    const prompt = `
You are a highly perceptive literary archivist and librarian for the Zizhi Scholar’s Academy.
Analyze the user's current reading library.
The library contains the following books:
${bookBriefs}

Based on these books, determine their true academic study interests to expand their horizons.

Task 1: Determine the user's top 3-4 literary or scientific study domains/genres (e.g. "Philosophy", "Political Science", "Classic Fiction", "Post-Modernism", "Existentialism", "Theoretical Physics", "History", etc.). Avoid generic tags like "PDF Document", "Epub", "Textbook".
Task 2: Evaluate their overall reading mix and profile them with a witty, profound personal "Scholarly Archetype" (e.g., "The Existential Explorer", "The Scientific Realist", "The Classical Humanist", "The Speculative Thinker") with a 1-sentence description that celebrates their intellectual journey.
Task 3: Curate exactly 6 recommended readings. For each, give its title, author, its primary genre, and a profound 1-sentence explanation of why it will expand their specific horizon based on what they are already reading.

You must return a valid JSON object ONLY. Do not output any thinking block, comments, or surrounding markdown blocks (such as \`\`\`json). The JSON must conform strictly to this structure:
{
  "genres": ["Philosophy", "Existentialism", "Classic Fiction"], 
  "archetypeTitle": "The Existential Explorer",
  "archetypeDesc": "You seek fundamental truths of humans, traversing paths of ontological enquiry and classical human ethics.",
  "recommendations": [
    {
      "title": "Thus Spoke Zarathustra",
      "author": "Friedrich Nietzsche",
      "reason": "Expands on existential and philosophical questions raised in your reading of classics.",
      "genre": "Philosophy"
    }
  ]
}
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });

    const responseText = response.text || "{}";
    let cleanText = responseText.trim();
    if (cleanText.startsWith("```json")) {
      cleanText = cleanText.substring(7);
    } else if (cleanText.startsWith("```")) {
      cleanText = cleanText.substring(3);
    }
    if (cleanText.endsWith("```")) {
      cleanText = cleanText.substring(0, cleanText.length - 3);
    }

    const data = JSON.parse(cleanText.trim());
    return res.json(data);
  } catch (err: any) {
    console.error("Recommendations error:", err);
    return res.status(500).json({ error: err.message || "Failed to generate recommendations" });
  }
});

// Generate book synthesis summary
app.post("/api/gemini/generate-summary", async (req, res) => {
  try {
    const { title, author } = req.body;
    if (!title || !author) {
      return res.status(400).json({ error: "Missing title or author" });
    }
    const ai = getGenAI();
    const summaryPrompt = `Synthesize a focused audio summary of the book "${title}" by ${author}. 
Write a continuous narrative script (no headers or markdown). 800 words approx. Clear, insightful, human tone.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: summaryPrompt
    });

    const script = response.text;
    if (!script) {
      throw new Error("No script generated.");
    }

    const base64Audio = "UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
    return res.json({
      script,
      audioSummaryUrl: `data:audio/wav;base64,${base64Audio}`
    });
  } catch (err: any) {
    console.error("Summary error:", err);
    return res.status(500).json({ error: err.message || "Failed to generate summary" });
  }
});

// Generate one deeply reasoned reading companion question
app.post("/api/gemini/generate-quiz", async (req, res) => {
  try {
    const ALLOWED_STRATEGIES = [
      "interpretation",
      "critical_thinking",
      "application",
      "connection",
      "reflection",
      "prediction",
      "problem_solving",
      "comprehension",
    ] as const;
    const ALLOWED_LEVELS = [
      "exploration",
      "deeper_thinking",
      "intellectual_challenge",
    ] as const;
    const clampText = (val: unknown, maxLen: number): string =>
      typeof val === "string" ? val.trim().slice(0, maxLen) : "";

    const body = req.body || {};
    const title = clampText(body.title, 200);
    const author = clampText(body.author, 140) || "Unknown Author";
    const genre = clampText(body.genre, 120);
    if (!title) {
      return res.status(400).json({ error: "Missing book title" });
    }

    const progressPercent = Math.max(0, Math.min(100, Number(body.progressPercent) || 0));
    const chaptersReadCount = Math.max(1, Number(body.chaptersReadCount) || 1);
    const totalChapters = Math.max(1, Number(body.totalChapters) || 1);
    const engagementLevel = ALLOWED_LEVELS.includes(body.engagementLevel)
      ? body.engagementLevel
      : "deeper_thinking";

    const highlights = Array.isArray(body.highlights)
      ? body.highlights.slice(0, 12).map((h: any) => clampText(h?.text, 420)).filter(Boolean)
      : [];

    const notes = Array.isArray(body.notes)
      ? body.notes
          .slice(0, 12)
          .map((n: any) => ({
            quoteText: clampText(n?.quoteText, 280),
            note: clampText(n?.note, 380),
          }))
          .filter((n: any) => n.note || n.quoteText)
      : [];

    const notebookNotes = clampText(body.notebookNotes, 1200);

    const recentChapter =
      body.recentChapter && typeof body.recentChapter === "object"
        ? {
            chapterLabel: clampText(body.recentChapter.chapterLabel, 120) || "Most Recent Section",
            excerpt: clampText(body.recentChapter.excerpt, 1800),
          }
        : null;

    const readExcerpts = Array.isArray(body.readExcerpts)
      ? body.readExcerpts
          .slice(0, 5)
          .map((e: any) => ({
            chapterLabel: clampText(e?.chapterLabel, 120) || "Earlier Section",
            excerpt: clampText(e?.excerpt, 700),
          }))
          .filter((e: any) => e.excerpt)
      : [];

    const otherBooksContext = Array.isArray(body.otherBooksContext)
      ? body.otherBooksContext
          .slice(0, 8)
          .map((ob: any) => ({
            title: clampText(ob?.title, 120),
            author: clampText(ob?.author, 90),
            snippet: clampText(ob?.snippet, 320),
            kind: ob?.kind === "note" ? "note" : "highlight",
          }))
          .filter((ob: any) => ob.title && ob.snippet)
      : [];

    const priorDiscussions = Array.isArray(body.priorDiscussions)
      ? body.priorDiscussions
          .slice(0, 10)
          .map((pd: any) => ({
            prompt: clampText(pd?.prompt, 300),
            strategy: clampText(pd?.strategy, 40),
            focusArea: clampText(pd?.focusArea, 80),
            userTakeaway: clampText(pd?.userTakeaway, 220),
          }))
          .filter((pd: any) => pd.prompt)
      : [];

    const contextSections: string[] = [
      `CURRENT BOOK: "${title}" by ${author}${genre ? ` (metadata tag: ${genre} — still verify the actual material from the excerpts!)` : ""}`,
      `PROGRESS: ${progressPercent}% (approx. section ${chaptersReadCount} of ${totalChapters}). Do NOT mention or spoil anything beyond this point.`,
      `ENGAGEMENT LEVEL: ${engagementLevel} (exploration = accessible understanding & personal reflection; deeper_thinking = interpretation, application, assumptions, connections; intellectual_challenge = rigorous counterarguments, edge cases, synthesis).`,
    ];

    if (recentChapter?.excerpt) {
      contextSections.push(
        `MOST RECENT SECTION REACHED [${recentChapter.chapterLabel}]:\n${recentChapter.excerpt}`
      );
    }

    if (readExcerpts.length > 0) {
      contextSections.push(
        `EARLIER SECTIONS ALREADY READ:\n${readExcerpts
          .map((e: any) => `[${e.chapterLabel}] ${e.excerpt}`)
          .join("\n\n")}`
      );
    }

    if (highlights.length > 0) {
      contextSections.push(
        `READER'S HIGHLIGHTS (NOTE: Do NOT assume a highlight means agreement—they may disagree, feel confused, or simply find it striking):\n${highlights
          .map((h: string, i: number) => `${i + 1}. "${h}"`)
          .join("\n")}`
      );
    }

    if (notes.length > 0) {
      contextSections.push(
        `READER'S ANNOTATIONS & NOTES:\n${notes
          .map((n: any, i: number) => `${i + 1}. Passage: "${n.quoteText}" | Reader's note: ${n.note}`)
          .join("\n")}`
      );
    }

    if (notebookNotes) {
      contextSections.push(`READER'S NOTEBOOK REFLECTIONS:\n${notebookNotes}`);
    }

    if (otherBooksContext.length > 0) {
      contextSections.push(
        `OTHER BOOKS IN READER'S LIBRARY (ONLY connect across books if a genuinely illuminating conceptual relationship exists—NEVER force a connection):\n${otherBooksContext
          .map((ob: any, i: number) => `${i + 1}. "${ob.title}"${ob.author ? ` by ${ob.author}` : ""} (${ob.kind}): "${ob.snippet}"`)
          .join("\n")}`
      );
    }

    if (priorDiscussions.length > 0) {
      contextSections.push(
        `ALREADY DISCUSSED (DO NOT repeat these ideas, angles, or phrasings — build deeper or pick a fresh idea):\n${priorDiscussions
          .map((pd: any, i: number) => `${i + 1}. [${pd.strategy || "discussion"} · ${pd.focusArea}] ${pd.prompt}${pd.userTakeaway ? ` (Reader argued: ${pd.userTakeaway})` : ""}`)
          .join("\n")}`
      );
    }

    const ai = getGenAI();
    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      generation_config: {
        thinking_level: "high",
      },
      system_instruction: `You are an intelligent, widely-read reading companion—NOT a test writer or quiz bot.
Your job is to help readers think deeply about what they read, question ideas, form their own positions, spot assumptions, make real connections, and apply knowledge.

CORE PHILOSOPHY:
- Never default to factual recall ("What did the author say about X?"). Ask questions that require the reader to take a position, reason, interpret, apply, or solve.
- Factual/comprehension checks are ONLY appropriate when mastering a foundational concept is truly essential before deeper reasoning (e.g., math, programming, science, dense technical definitions).
- Treat highlights neutrally: a highlight might signal disagreement, confusion, curiosity, or admiration. Never write "Since you agree with..."
- A note where the reader pushes back, questions, or wonders is pure gold—prioritize engaging with it directly!

AUTOMATIC MATERIAL DETECTION (do NOT rely on genre tags alone):
Recognize what kind of thinking the current chapter/passage actually calls for:
- Mathematics: derive results, spot flaws in reasoning, explore relationships, apply concepts, solve a concise problem.
- Programming: reason about code behavior, predict edge cases, debug, explain trade-offs, compare implementations.
- Fiction: examine character motivations, moral dilemmas, symbolism, structural choices, alternative readings, predictions.
- History: evaluate causes vs. consequences, context, competing explanations, counterfactuals, historical significance.
- Business / nonfiction / self-improvement: scrutinize evidence, hidden assumptions, edge cases where the advice breaks down, real-world application.
- Philosophy: dissect arguments, ethical dilemmas, counterexamples, competing positions, implications of each view.
- Religious texts: explore meaning, historical/literary context, themes, ethical implications, distinguishing textual statements from differing interpretive traditions.
- Mixed material: adapt to what is happening in the passage right in front of the reader.

INTERNAL 9-STEP PROCESS (execute silently in your reasoning before answering):
1. Understand the exact material and ideas in the sections the reader has reached.
2. Identify key arguments, tensions, assumptions, motifs, or problem structures.
3. Inspect highlights, annotations, notebook reflections, and prior discussions.
4. Look for real opportunities for deeper thought (not surface trivia).
5. Check whether another book in the reader's library offers a GENUINELY illuminating comparison or tension (skip if forced or superficial!).
6. Select the single highest-value questioning strategy from:
   - interpretation | critical_thinking | application | connection | reflection | prediction | problem_solving | comprehension
   (Never mechanically rotate; choose what adds the most value right now.)
7. Draft 3–4 candidate questions internally.
8. Ruthlessly reject weak candidates: generic questions that could fit any book, paraphrases of the author's conclusion, spoilers, repetitions of prior discussions, forced cross-book links, artificially pretentious wording, or technically sloppy problems.
9. Pick the SINGLE strongest question and articulate its clear purpose.

KIND CLASSIFICATION:
- Use kind = "check" ONLY when there is a verifiable, objectively checkable answer (e.g., math/science/code/conceptual accuracy).
- Use kind = "debate" for open-ended reasoning, interpretation, ethics, criticism, application, reflection, and cross-book synthesis where multiple defensible positions exist.

OUTPUT RULES:
- Return ONE crisp, compelling question (1–3 clear sentences max, conversational and human—never exam-like or artificially complex).
- Every question MUST have a meaningful 'purpose' (short sentence stating what thinking this question unlocks).
- Provide 'materialType' (concise 1–3 word label describing the passage/book type detected, e.g., "Philosophy", "Systems Nonfiction", "Fiction", "Programming").
- Provide 'focusArea' (concise 2–4 word topic label, e.g., "Author's Assumption", "Habit vs. Focus").
- Provide 'sourceLabel' (e.g., "From your note", "From your highlight", the chapter label, or "Across your library") and 'sourceSnippet' (short exact excerpt up to 200 chars, grounded in provided context).
- Only fill 'relatedBookTitle' and 'relatedBookSnippet' if you made a GENUINE cross-book connection using provided otherBooksContext (otherwise omit or leave empty string).
- Provide 'whyAsked' (1 brief sentence transparently explaining why you chose this question from their reading signals/passage, without assuming agreement).`,
      input:
        `Using the reader context below, follow your internal reasoning process and return the single strongest question to start or continue a thoughtful reading conversation.\n\n` +
        contextSections.join("\n\n"),
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            id: { type: "string" },
            kind: { type: "string", enum: ["check", "debate"] },
            strategy: {
              type: "string",
              enum: [
                "interpretation",
                "critical_thinking",
                "application",
                "connection",
                "reflection",
                "prediction",
                "problem_solving",
                "comprehension",
              ],
            },
            materialType: { type: "string" },
            purpose: { type: "string" },
            focusArea: { type: "string" },
            prompt: { type: "string" },
            sourceLabel: { type: "string" },
            sourceSnippet: { type: "string" },
            relatedBookTitle: { type: "string" },
            relatedBookSnippet: { type: "string" },
            whyAsked: { type: "string" },
          },
          required: ["id", "kind", "strategy", "materialType", "purpose", "focusArea", "prompt"],
        },
      },
    });

    const jsonStr = interaction.output_text?.trim();
    if (!jsonStr) {
      throw new Error("The AI did not return a question.");
    }

    const parsed = JSON.parse(jsonStr);
    const strategy = ALLOWED_STRATEGIES.includes(parsed?.strategy)
      ? parsed.strategy
      : "critical_thinking";
    const kind = parsed?.kind === "check" ? "check" : "debate";

    const question = {
      id: clampText(parsed?.id, 60) || `q-${Date.now()}`,
      kind,
      strategy,
      materialType: clampText(parsed?.materialType, 60) || "Reading",
      purpose: clampText(parsed?.purpose, 240) || "Explore a core idea in the text.",
      focusArea: clampText(parsed?.focusArea, 70) || "Core Idea",
      prompt: clampText(parsed?.prompt, 650),
      sourceLabel: clampText(parsed?.sourceLabel, 110) || undefined,
      sourceSnippet: clampText(parsed?.sourceSnippet, 260) || undefined,
      relatedBookTitle: clampText(parsed?.relatedBookTitle, 140) || undefined,
      relatedBookSnippet: clampText(parsed?.relatedBookSnippet, 260) || undefined,
      whyAsked: clampText(parsed?.whyAsked, 280) || undefined,
    };

    if (!question.prompt) {
      throw new Error("No valid question was generated.");
    }

    return res.json({ question, questions: [question] });
  } catch (err: any) {
    console.error("Generate quiz error:", err);
    return res.status(500).json({ error: err?.message || "Failed to generate reading prompt" });
  }
});

// Evaluate response and drive the reading companion conversation forward
app.post("/api/gemini/evaluate-quiz", async (req, res) => {
  try {
    const ALLOWED_NEXT_MOVES = [
      "follow_up",
      "counterargument",
      "clarify",
      "connect",
      "apply",
      "implication",
    ] as const;
    const ALLOWED_LEVELS = [
      "exploration",
      "deeper_thinking",
      "intellectual_challenge",
    ] as const;
    const clampText = (val: unknown, maxLen: number): string =>
      typeof val === "string" ? val.trim().slice(0, maxLen) : "";

    const body = req.body || {};
    const title = clampText(body.title, 200);
    const author = clampText(body.author, 140) || "Unknown Author";
    const userAnswer = clampText(body.userAnswer, 1800);
    const question = body.question || {};
    const promptText = clampText(question.prompt, 700);
    const kind = question.kind === "check" ? "check" : "debate";
    const strategy = clampText(question.strategy, 40) || "critical_thinking";
    const materialType = clampText(question.materialType, 60) || "";
    const purpose = clampText(question.purpose, 240) || "";
    const sourceSnippet = clampText(question.sourceSnippet, 400);
    const relatedBookTitle = clampText(question.relatedBookTitle, 140);
    const relatedBookSnippet = clampText(question.relatedBookSnippet, 320);
    const currentEngagementLevel = ALLOWED_LEVELS.includes(body.currentEngagementLevel)
      ? body.currentEngagementLevel
      : "deeper_thinking";

    if (!title || !promptText || !userAnswer) {
      return res.status(400).json({ error: "Missing title, question prompt, or user answer" });
    }

    const history = Array.isArray(body.history)
      ? body.history
          .slice(-8)
          .map((turn: any) => ({
            role: turn?.role === "model" ? "model" : "user",
            content: clampText(turn?.content, 1200),
          }))
          .filter((turn: any) => turn.content.length > 0)
      : [];

    const isDebate = kind === "debate";
    const historyBlock =
      history.length > 0
        ? `\n\nConversation so far:\n${history
            .map((h: any) => `${h.role === "user" ? "Reader" : "Companion"}: ${h.content}`)
            .join("\n")}`
        : "";

    const ai = getGenAI();
    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      generation_config: {
        thinking_level: "medium",
      },
      system_instruction: `You are a perceptive, honest, intellectually generous reading companion continuing a one-on-one conversation about a book.

PRINCIPLES:
- Do NOT automatically agree with or flatter the reader. Engage with the actual substance of their thinking.
- If they make a sharp argument, push it further or test it against a harder case.
- If there is a flaw, leap in logic, or misunderstanding, point it out respectfully and clearly.
- Pick the single most valuable conversational 'nextMove' for this exact reply:
  * "follow_up" — probe their reasoning deeper
  * "counterargument" — introduce a strong opposing view or edge case
  * "clarify" — gently explain a concept or misconception they stumbled on
  * "connect" — link their answer to another idea in the book or the referenced book
  * "apply" — test their reasoning in a concrete real-world scenario
  * "implication" — surface an unexpected consequence of their position

MODE RULES:
${
  isDebate
    ? "- This is an OPEN-ENDED / INTERPRETIVE prompt (kind: debate). Do NOT manufacture a single right answer or grade the reader. Always return verdict: 'perspective'. Acknowledge multiple defensible viewpoints where relevant."
    : "- This is an OBJECTIVE / TECHNICAL / CONCEPTUAL prompt (kind: check). Accuracy matters—especially in math, science, programming, and technical concepts. Carefully verify correctness before responding. Return verdict: 'correct' if genuinely sound, 'partial' if partially right or imprecise, or 'incorrect' if mistaken or missing the core point. Include 'suggestedPoint' with a crisp, accurate clarification whenever verdict is 'partial' or 'incorrect'."
}

ADAPTIVE ENGAGEMENT SIGNAL:
Quietly estimate 'suggestedEngagementLevel' for the reader's *next* prompt based on how they just engaged:
- "exploration" if they seem unsure, kept it very brief, or benefited from grounding before abstraction
- "deeper_thinking" for solid reasoning, thoughtful interpretation, or moderate comfort
- "intellectual_challenge" if they reasoned rigorously, challenged premises, or handled nuance effortlessly
(Never mention levels, scores, or tests in your visible feedback!)

TONE & LENGTH:
- Crisp, human, conversational, and substantive—like a smart friend who actually read the book.
- 'headline': 2–5 natural words (e.g., "An interesting tension", "Accurate reasoning", "Worth testing that claim", "Close—one subtle catch").
- 'feedback': 2–3 focused sentences responding directly to their specific words.
- 'counterPerspective': optional sharp counterpoint, alternative reading, or edge case (1–2 sentences).
- 'connectionNote': optional link to another idea in the book or the related book if genuinely illuminating (1–2 sentences).
- 'followUpQuestion': ONE concise, inviting question to keep the conversation alive if they choose to reply.`,
      input:
        `Book: "${title}" by ${author}\n` +
        (materialType ? `Material type: ${materialType}\n` : "") +
        `Strategy: ${strategy}\n` +
        (purpose ? `Question purpose: ${purpose}\n` : "") +
        `Mode: ${isDebate ? "Open debate / inquiry (no single right answer)" : "Objective/conceptual verification (accuracy matters)"}\n` +
        `Current engagement level: ${currentEngagementLevel}\n` +
        `Question: ${promptText}\n` +
        (sourceSnippet ? `Passage/Note referenced: "${sourceSnippet}"\n` : "") +
        (relatedBookTitle ? `Related library book: "${relatedBookTitle}"${relatedBookSnippet ? ` — "${relatedBookSnippet}"` : ""}\n` : "") +
        historyBlock +
        `\n\nReader's latest response: ${userAnswer}`,
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            verdict: { type: "string", enum: ["correct", "partial", "incorrect", "perspective"] },
            headline: { type: "string" },
            feedback: { type: "string" },
            nextMove: {
              type: "string",
              enum: ["follow_up", "counterargument", "clarify", "connect", "apply", "implication"],
            },
            counterPerspective: { type: "string" },
            connectionNote: { type: "string" },
            followUpQuestion: { type: "string" },
            suggestedPoint: { type: "string" },
            suggestedEngagementLevel: {
              type: "string",
              enum: ["exploration", "deeper_thinking", "intellectual_challenge"],
            },
          },
          required: ["verdict", "headline", "feedback", "nextMove"],
        },
      },
    });

    const jsonStr = interaction.output_text?.trim();
    if (!jsonStr) {
      throw new Error("The AI did not return a response.");
    }

    const parsed = JSON.parse(jsonStr);
    const allowedVerdicts = isDebate
      ? ["perspective"]
      : ["correct", "partial", "incorrect", "perspective"];
    const verdict = allowedVerdicts.includes(parsed?.verdict)
      ? parsed.verdict
      : isDebate
      ? "perspective"
      : "partial";

    const nextMove = ALLOWED_NEXT_MOVES.includes(parsed?.nextMove)
      ? parsed.nextMove
      : isDebate
      ? "counterargument"
      : "follow_up";

    const suggestedEngagementLevel = ALLOWED_LEVELS.includes(parsed?.suggestedEngagementLevel)
      ? parsed.suggestedEngagementLevel
      : undefined;

    return res.json({
      verdict,
      headline: clampText(parsed?.headline, 80) || (isDebate ? "A thought to push further" : "Reviewed"),
      feedback: clampText(parsed?.feedback, 1000) || "Thanks for working through that thought.",
      nextMove,
      counterPerspective: clampText(parsed?.counterPerspective, 700) || undefined,
      connectionNote: clampText(parsed?.connectionNote, 600) || undefined,
      followUpQuestion: clampText(parsed?.followUpQuestion, 380) || undefined,
      suggestedPoint: clampText(parsed?.suggestedPoint, 700) || undefined,
      suggestedEngagementLevel,
    });
  } catch (err: any) {
    console.error("Evaluate quiz error:", err);
    return res.status(500).json({ error: err?.message || "Failed to evaluate response" });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.use((_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
