import { bpsLabel, longDate, money, qtyLabel } from "@/lib/format";
import type { PricedLine, QuoteTotals } from "@/lib/quote-math";

export type LetterLine = {
  kind: "labor" | "material";
  description: string;
  qty: number;
  unit: string;
  unitCents: number;
  lineCents: number;
};

export type LetterRoom = {
  name: string;
  lines: LetterLine[];
};

export type QuoteLetterInput = {
  quoteNumber: number;
  preparedOn: Date;
  validityDays: number;
  contractorName: string;
  companyName: string;
  licenseNo: string;
  clientName: string;
  projectName: string;
  siteAddress: string;
  rooms: LetterRoom[];
  totals: QuoteTotals;
};

export function roomsFromPriced(lines: PricedLine[], roomOrder: string[]): LetterRoom[] {
  const names = [...roomOrder];
  for (const line of lines) {
    if (!names.includes(line.roomName)) names.push(line.roomName);
  }
  return names.map((name) => ({
    name,
    lines: lines
      .filter((line) => line.roomName === name)
      .map((line) => ({
        kind: line.kind,
        description: line.description,
        qty: line.qty,
        unit: line.unit,
        unitCents: line.unitCents,
        lineCents: line.lineCents,
      })),
  }));
}

export function writeQuoteBody(input: QuoteLetterInput): string {
  const company = input.companyName.trim() || input.contractorName;
  const license = input.licenseNo.trim()
    ? `License ${input.licenseNo.trim()}`
    : "Contractor license on file with the company";
  const blocks: string[] = [
    company.toUpperCase(),
    `Quote ${String(input.quoteNumber).padStart(4, "0")}`,
    `Prepared ${longDate(input.preparedOn)} for ${input.clientName}`,
    `Project: ${input.projectName}`,
    `Site: ${input.siteAddress}`,
    `Prepared by ${input.contractorName}. ${license}.`,
    "",
    "This letter prices the rooms and line items saved from the walkthrough. Each line total is quantity times unit price, rounded to the nearest cent. Markup is applied to the combined labor and material subtotal. Sales tax is applied to that subtotal plus markup. The figures below are the saved totals, not a second estimate.",
    "",
  ];

  for (const room of input.rooms) {
    blocks.push(room.name.toUpperCase());
    if (room.lines.length === 0) {
      blocks.push("No priced work is recorded in this room.");
      blocks.push("");
      continue;
    }
    for (const line of room.lines) {
      const kind = line.kind === "labor" ? "Labor" : "Material";
      blocks.push(
        `${kind}: ${line.description} — ${qtyLabel(line.qty)} ${line.unit} × ${money(line.unitCents)} = ${money(line.lineCents)}`,
      );
    }
    const roomTotal = room.lines.reduce((sum, line) => sum + line.lineCents, 0);
    blocks.push(`Room total ${money(roomTotal)}`);
    blocks.push("");
  }

  blocks.push("TOTALS");
  blocks.push(`Labor ${money(input.totals.laborCents)}`);
  blocks.push(`Materials ${money(input.totals.materialCents)}`);
  blocks.push(`Subtotal ${money(input.totals.subtotalCents)}`);
  blocks.push(`Markup ${bpsLabel(input.totals.markupBps)} ${money(input.totals.markupCents)}`);
  blocks.push(`Tax ${bpsLabel(input.totals.taxRateBps)} ${money(input.totals.taxCents)}`);
  blocks.push(`Total ${money(input.totals.totalCents)}`);
  blocks.push("");
  blocks.push(
    `This quote is valid for ${input.validityDays} days from the prepared date. Work starts after written acceptance of this total. Allowances are the amounts listed above. Northspan Quote calculates these cents and writes this letter. It does not collect payment.`,
  );
  return blocks.join("\n");
}

export function writeTotalsOnly(quoteNumber: number, totals: QuoteTotals): string {
  return [
    `Quote ${String(quoteNumber).padStart(4, "0")}`,
    "The quote writer is turned off (quoteWriterEnabled). Totals were still calculated in integer cents and saved on this quote.",
    `Subtotal ${money(totals.subtotalCents)}`,
    `Markup ${bpsLabel(totals.markupBps)} ${money(totals.markupCents)}`,
    `Tax ${bpsLabel(totals.taxRateBps)} ${money(totals.taxCents)}`,
    `Total ${money(totals.totalCents)}`,
    "Turn the writer back on to produce the customer letter from these same facts.",
  ].join("\n");
}
