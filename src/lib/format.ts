import { SHOP_ZONE } from "@/lib/constants";

export function money(cents: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}

export function qtyLabel(qty: number) {
  const rounded = Math.round(qty * 1000) / 1000;
  return rounded.toLocaleString("en-US", { maximumFractionDigits: 3 });
}

export function bpsLabel(bps: number) {
  const text = (bps / 100).toFixed(2).replace(/\.00$/, "").replace(/(\.\d)0$/, "$1");
  return `${text}%`;
}

export function bpsInput(bps: number) {
  return (bps / 100).toFixed(2);
}

export function longDate(date: Date) {
  return new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: SHOP_ZONE }).format(date);
}

export function dateTime(date: Date) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: SHOP_ZONE,
  }).format(date);
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function parseFeatures(raw: string) {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.every((item) => typeof item === "string")) return parsed;
  } catch {
    return raw
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
  }
  return [];
}

export function safeNextPath(value: string, fallback: string) {
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\") || value.includes("\n")) return fallback;
  if (value.startsWith("/api") || value.startsWith("/login") || value.startsWith("/register")) return fallback;
  return value;
}
