import { GoogleGenAI } from "@google/genai";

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

export default async function handler(req: any, res: any) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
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

    const isDebate = kind === "debate";
    const historyBlock =
      history.length > 0
        ? `\n\nConversation so far:\n${history
            .map((h: any) => `${h.role === "user" ? "Reader" : "Companion"}: ${h.content}`)
            .join("\n")}`
        : "";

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

    return res.status(200).json({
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
}
