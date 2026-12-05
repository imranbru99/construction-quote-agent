import type { LineKind } from "@/lib/constants";

export type QuoteLineInput = {
  kind: LineKind;
  description: string;
  qty: number;
  unit: string;
  unitCents: number;
  roomName: string;
};

export type PricedLine = QuoteLineInput & { lineCents: number };

export type QuoteTotals = {
  lines: PricedLine[];
  laborCents: number;
  materialCents: number;
  subtotalCents: number;
  markupBps: number;
  markupCents: number;
  taxableCents: number;
  taxRateBps: number;
  taxCents: number;
  totalCents: number;
};

export function lineTotalCents(qty: number, unitCents: number): number {
  if (!Number.isFinite(qty) || !Number.isInteger(unitCents)) {
    throw new Error("Quantity and unit price must be finite numbers.");
  }
  if (qty < 0 || unitCents < 0) throw new Error("Quantity and unit price cannot be negative.");
  if (unitCents > 100_000_000) throw new Error("Unit price is too large.");
  const milli = Math.round(qty * 1000);
  if (!Number.isSafeInteger(milli) || milli > 1_000_000_000) throw new Error("Quantity is too large.");
  const product = milli * unitCents;
  if (!Number.isSafeInteger(product)) throw new Error("Line total overflow.");
  return Math.round(product / 1000);
}

export function applyBps(amountCents: number, bps: number): number {
  if (!Number.isInteger(amountCents) || !Number.isInteger(bps)) {
    throw new Error("Basis-point math requires integers.");
  }
  if (amountCents < 0) throw new Error("Amount cannot be negative.");
  if (bps < 0 || bps > 10000) throw new Error("Rate must be between 0 and 100 percent.");
  const product = amountCents * bps;
  if (!Number.isSafeInteger(product)) throw new Error("Rate total overflow.");
  return Math.round(product / 10000);
}

export function priceQuote(lines: QuoteLineInput[], markupBps: number, taxRateBps: number): QuoteTotals {
  if (lines.length === 0) throw new Error("Add at least one line item before building a quote.");
  const priced = lines.map((line) => {
    const lineCents = lineTotalCents(line.qty, line.unitCents);
    if (lineCents < 1) throw new Error(`"${line.description}" rounded to zero cents.`);
    return { ...line, lineCents };
  });
  const laborCents = priced.filter((line) => line.kind === "labor").reduce((sum, line) => sum + line.lineCents, 0);
  const materialCents = priced.filter((line) => line.kind === "material").reduce((sum, line) => sum + line.lineCents, 0);
  const subtotalCents = laborCents + materialCents;
  const markupCents = applyBps(subtotalCents, markupBps);
  const taxableCents = subtotalCents + markupCents;
  const taxCents = applyBps(taxableCents, taxRateBps);
  const totalCents = taxableCents + taxCents;
  return {
    lines: priced,
    laborCents,
    materialCents,
    subtotalCents,
    markupBps,
    markupCents,
    taxableCents,
    taxRateBps,
    taxCents,
    totalCents,
  };
}

export function assertQuoteMath() {
  if (lineTotalCents(6.5, 8500) !== 55250) throw new Error("Hourly line math failed.");
  if (lineTotalCents(12.25, 375) !== 4594) throw new Error("Fractional quantity rounding failed.");
  if (lineTotalCents(7.5, 7800) !== 58500) throw new Error("Half-hour line math failed.");
  if (applyBps(100000, 2000) !== 20000) throw new Error("Markup math failed.");
  if (applyBps(120000, 825) !== 9900) throw new Error("Tax math failed.");
  const priced = priceQuote(
    [
      {
        kind: "labor",
        description: "Hang doors",
        qty: 2,
        unit: "hr",
        unitCents: 5000,
        roomName: "Hall",
      },
    ],
    1000,
    1000,
  );
  if (
    priced.subtotalCents !== 10000 ||
    priced.markupCents !== 1000 ||
    priced.taxableCents !== 11000 ||
    priced.taxCents !== 1100 ||
    priced.totalCents !== 12100
  ) {
    throw new Error("Quote total math failed.");
  }
}
