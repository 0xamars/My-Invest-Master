export type AssistantTextShape = "string" | "array" | "empty";

export type AssistantText = {
  text: string;
  shape: AssistantTextShape;
};

function partText(part: unknown): string {
  if (typeof part === "string") return part;
  if (!part || typeof part !== "object") return "";
  const row = part as { type?: unknown; text?: unknown; content?: unknown };
  const type = typeof row.type === "string" ? row.type : "";
  if (type === "reasoning" || type === "thinking" || type === "reasoning_text") {
    return "";
  }
  if (typeof row.text === "string") return row.text;
  if (typeof row.content === "string") return row.content;
  return "";
}

/** Visible answer text. Reasoning parts are not the answer. */
export function readAssistantText(content: unknown): AssistantText {
  if (typeof content === "string") {
    const text = content.trim();
    return { text, shape: text ? "string" : "empty" };
  }
  if (Array.isArray(content)) {
    const text = content.map(partText).join("").trim();
    return { text, shape: text ? "array" : "empty" };
  }
  return { text: "", shape: "empty" };
}
