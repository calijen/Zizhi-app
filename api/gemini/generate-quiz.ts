import { GoogleGenAI } from "@google/genai";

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

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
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
      ? body.highlights
          .slice(0, 12)
          .map((h: any) => clampText(h?.text, 420))
          .filter(Boolean)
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

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: "GEMINI_API_KEY environment variable is missing." });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: { "User-Agent": "aistudio-build" },
      },
    });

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

    return res.status(200).json({ question, questions: [question] });
  } catch (err: any) {
    console.error("Generate quiz error:", err);
    return res.status(500).json({ error: err?.message || "Failed to generate reading prompt" });
  }
}
