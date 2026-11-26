export interface AiDraft {
  prompt: string;
  providerId: string;
  referenceName: string;
}
const key = (id: string) => `design-ai-draft:${id}`;
export function readAiDraft(id: string): AiDraft {
  try {
    const data = JSON.parse(sessionStorage.getItem(key(id)) || "{}");
    return {
      prompt: typeof data.prompt === "string" ? data.prompt.slice(0, 2000) : "",
      providerId: typeof data.providerId === "string" ? data.providerId : "",
      referenceName:
        typeof data.referenceName === "string" ? data.referenceName : "",
    };
  } catch {
    return { prompt: "", providerId: "", referenceName: "" };
  }
}
export function writeAiDraft(id: string, draft: AiDraft) {
  sessionStorage.setItem(key(id), JSON.stringify(draft));
}
