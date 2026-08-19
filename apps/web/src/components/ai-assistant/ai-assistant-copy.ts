export const AI_ASSISTANT_TAGLINE =
  'Your insightful tool for a productive day';

export const AI_ASSISTANT_OPEN_EVENT = 'saas:open-ai-assistant';

export function openAiAssistant(
  conversationId?: string | null,
  options?: { draft?: string },
) {
  if (typeof window === 'undefined') {
    return;
  }
  window.dispatchEvent(
    new CustomEvent(AI_ASSISTANT_OPEN_EVENT, {
      detail: {
        conversationId: conversationId ?? null,
        draft: options?.draft ?? null,
      },
    }),
  );
}
