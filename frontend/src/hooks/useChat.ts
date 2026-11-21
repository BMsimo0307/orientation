/** Chat / RAG hook. */
import { useMutation } from "@tanstack/react-query";
import { chatApi, type ChatResponse, type UserProfileInput } from "@/lib/api";

export function useChat() {
  return useMutation({
    mutationFn: ({ question, lang }: { question: string; lang: string }) =>
      chatApi.ask(question, lang),
  });
}

export function useAnonymousChat() {
  return useMutation({
    mutationFn: ({
      question,
      lang,
      profile,
    }: {
      question: string;
      lang: string;
      profile?: UserProfileInput;
    }) => chatApi.askAnonymous(question, lang, profile),
  });
}