/** Utility functions. */
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(num: number | null | undefined, decimals = 1): string {
  if (num === null || num === undefined) return "—";
  return num.toFixed(decimals);
}

export function getCompatibilityColor(level: string): string {
  const l = level.toLowerCase();
  if (l === "élevé" || l === "high") return "text-brand-400 bg-brand-900/30 border-brand-500/30";
  if (l === "moyen" || l === "medium") return "text-accent-400 bg-accent-900/30 border-accent-500/30";
  return "text-surface-400 bg-surface-800/50 border-surface-600/30";
}

export function getCompatibilityLabel(level: string, t: (key: string) => string): string {
  const l = level.toLowerCase();
  if (l === "élevé" || l === "high") return t("dashboard.compatibility.high");
  if (l === "moyen" || l === "medium") return t("dashboard.compatibility.medium");
  return t("dashboard.compatibility.low");
}

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + "...";
}

export function debounce<T extends (...args: unknown[]) => unknown>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout>;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}