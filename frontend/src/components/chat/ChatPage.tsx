"use client";

import { useState, useRef, useEffect } from "react";
import { useTranslations } from "next-intl";
import { Send, Loader2, Globe, Bot, FileText, AlertTriangle, Sparkles } from "lucide-react";
import { useChat, useAnonymousChat } from "@/hooks/useChat";
import { useAuthStore } from "@/hooks/useAuth";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ScrollArea } from "@/components/ui/ScrollArea";
import { cn } from "@/lib/utils";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Array<Record<string, any>>;
  citedSources?: string[];
  isLoading?: boolean;
}

export function ChatPage() {
  const t = useTranslations("chat");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [lang, setLang] = useState<"fr" | "ar" | "en">("fr");
  const [showSuggestions, setShowSuggestions] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  const { user } = useAuthStore();
  const chatMutation = useChat();
  const anonymousChatMutation = useAnonymousChat();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    scrollAreaRef.current?.scrollTo({ top: scrollAreaRef.current.scrollHeight, behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e?: React.FormEvent, textOverride?: string) => {
    e?.preventDefault();
    const textToSend = (textOverride ?? input).trim();
    if (!textToSend) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: textToSend,
    };

    setMessages((prev) => [...prev, userMessage]);
    setShowSuggestions(false);
    const question = textToSend;
    setInput("");

    // Add loading message
    const loadingId = (Date.now() + 1).toString();
    setMessages((prev) => [...prev, { id: loadingId, role: "assistant", content: "", isLoading: true }]);

    try {
      const profile = user
        ? {
            current_program: user.current_program,
            academic_level: user.academic_level,
            interests: user.interests,
            city: user.city,
            notes_gpa: user.notes_gpa,
          }
        : undefined;

      const result = user
        ? await chatMutation.mutateAsync({ question, lang })
        : await anonymousChatMutation.mutateAsync({ question, lang, profile });

      setMessages((prev) =>
        prev.map((m) =>
          m.id === loadingId
            ? { id: loadingId, role: "assistant", content: result.answer, sources: result.sources, citedSources: result.cited_sources }
            : m
        )
      );
    } catch (error) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === loadingId
            ? { id: loadingId, role: "assistant", content: `❌ ${error instanceof Error ? error.message : "Erreur inconnue"}` }
            : m
        )
      );
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    handleSend(undefined, suggestion);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-200px)] min-h-[500px] bg-white dark:bg-surface-900 rounded-2xl border border-surface-200 dark:border-surface-700 overflow-hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 border-b border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800/50">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-brand-100 dark:bg-brand-900/30 rounded-xl">
            <Bot className="h-5 w-5 text-brand-600 dark:text-brand-400" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-surface-900 dark:text-surface-100">{t("title")}</h2>
            <p className="text-sm text-surface-500 dark:text-surface-400">{t("subtitle")}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value as "fr" | "ar" | "en")}
            className="px-3 py-1.5 rounded-lg border border-surface-300 dark:border-surface-600 bg-white dark:bg-surface-800 text-sm text-surface-700 dark:text-surface-200 focus:outline-none focus:ring-2 focus:ring-brand-500"
          >
            <option value="fr">🇫🇷 Français</option>
            <option value="ar">🇲🇦 العربية</option>
            <option value="en">🇬🇧 English</option>
          </select>
          {user && (
            <Badge variant="success" className="gap-1">
              <Sparkles className="h-3 w-3" />
              Connecté
            </Badge>
          )}
        </div>
      </div>

      {/* Messages */}
      <div
        ref={scrollAreaRef}
        className="flex-1 overflow-y-auto p-4 space-y-4"
        dir={lang === "ar" ? "rtl" : "ltr"}
      >
        {messages.length === 0 && showSuggestions && (
          <div className="flex flex-col items-center justify-center h-full text-center text-surface-500 dark:text-surface-400">
            <Bot className="h-16 w-16 mx-auto mb-4 opacity-50" />
            <h3 className="text-lg font-medium text-surface-700 dark:text-surface-300 mb-2">
              {t("title")}
            </h3>
            <p className="mb-6 max-w-md">{t("subtitle")}</p>
            <div className="flex flex-col sm:flex-row gap-2 w-full max-w-md">
              {(t.raw("suggestions") as string[])?.map((s: string, i: number) => (
                <Button
                  key={i}
                  variant="outline"
                  className="text-left justify-start w-full"
                  onClick={() => handleSuggestionClick(s)}
                >
                  {s}
                </Button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message) => (
          <div
            key={message.id}
            className={cn(
              "flex gap-3 animate-fade-in",
              message.role === "user" && "flex-row-reverse"
            )}
          >
            <div
              className={cn(
                "w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0",
                message.role === "user"
                  ? "bg-brand-100 dark:bg-brand-900/30 text-brand-600 dark:text-brand-400"
                  : "bg-surface-100 dark:bg-surface-800 text-surface-600 dark:text-surface-400"
              )}
            >
              {message.role === "user" ? (
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              ) : (
                <Bot className="h-5 w-5" />
              )}
            </div>
            <div
              className={cn(
                "max-w-[80%] lg:max-w-[70%]",
                message.role === "user" ? "text-right" : "text-left"
              )}
            >
              <div
                className={cn(
                  "px-4 py-3 rounded-2xl",
                  message.role === "user"
                    ? "bg-brand-600 text-white rounded-tr-sm"
                    : "bg-surface-100 dark:bg-surface-800 text-surface-900 dark:text-surface-100 rounded-tl-sm"
                )}
              >
                {message.isLoading ? (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>{t("thinking")}</span>
                  </div>
                ) : (
                  <div className="whitespace-pre-wrap prose prose-sm dark:prose-invert max-w-none">
                    {message.content}
                  </div>
                )}
              </div>

              {/* Sources */}
              {(message.citedSources?.length || message.sources?.length) && !message.isLoading && (
                <div className="mt-2 pt-2 border-t border-surface-200 dark:border-surface-700">
                  <details className="group">
                    <summary className="flex items-center gap-1.5 text-xs text-surface-500 dark:text-surface-400 cursor-pointer">
                      <FileText className="h-3.5 w-3.5" />
                      {t("sources")} ({message.citedSources?.length || message.sources?.length})
                    </summary>
                    <div className="mt-2 space-y-1 text-xs text-surface-500 dark:text-surface-400">
                      {message.citedSources?.map((s, i) => (
                        <div key={i} className="flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-brand-500" />
                          {s}
                        </div>
                      ))}
                      {(!message.citedSources?.length || message.citedSources.length === 0) &&
                        message.sources?.map((s, i) => (
                          <div key={i} className="flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-surface-400" />
                            {s.name != null ? String(s.name) : ""}{s.city != null ? `, ${String(s.city)}` : ""}
                          </div>
                        ))}
                    </div>
                  </details>
                </div>
              )}
            </div>
          </div>
        ))}

        <div ref={messagesEndRef} />
      </div>

      {/* Disclaimer */}
      <div className="px-4 py-2 border-t border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800/50">
        <p className="flex items-center gap-1.5 text-xs text-surface-500 dark:text-surface-400">
          <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0" />
          {t("disclaimer")}
        </p>
      </div>

      {/* Input */}
      <form onSubmit={handleSend} className="p-4 border-t border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900">
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("placeholder")}
              className="pr-12"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
            />
          </div>
          <Button
            type="submit"
            disabled={!input.trim() || chatMutation.isPending || anonymousChatMutation.isPending}
            size="lg"
            className="h-12"
          >
            <Send className="h-5 w-5" />
          </Button>
        </div>
      </form>
    </div>
  );
}