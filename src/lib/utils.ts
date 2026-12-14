import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

/**
 * Only allow same-app relative paths through the `next` parameter.
 * Anything absolute, protocol-relative, or malformed falls back to /lists.
 */
export function safeNextPath(value: string | null | undefined) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/lists";
  }

  if (value.startsWith("/\\") || value.includes("\0")) {
    return "/lists";
  }

  try {
    const url = new URL(value, "https://app.local");
    if (url.origin !== "https://app.local") return "/lists";
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/lists";
  }
}

export function firstName(email: string | null | undefined) {
  if (!email) return "there";
  const local = email.split("@")[0] ?? "";
  const cleaned = local.replace(/[._-]+/g, " ").trim();
  if (!cleaned) return "there";
  return cleaned
    .split(" ")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function todayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isOverdue(
  dueDate: string | null | undefined,
  isDone: boolean,
  today = todayKey(),
) {
  return Boolean(dueDate && !isDone && dueDate < today);
}

export function formatDueDate(dueDate: string) {
  const [year, month, day] = dueDate.split("-").map(Number);
  if (!year || !month || !day) return dueDate;

  const date = new Date(year, month - 1, day);
  const today = new Date();
  const tomorrow = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() + 1,
  );
  const todayString = todayKey(today);
  const tomorrowString = todayKey(tomorrow);

  if (dueDate === todayString) return "today";
  if (dueDate === tomorrowString) return "tomorrow";

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: year === today.getFullYear() ? undefined : "numeric",
  }).format(date);
}
