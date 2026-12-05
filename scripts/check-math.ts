import { assertQuoteMath, priceQuote } from "../src/lib/quote-math";

assertQuoteMath();
const sample = priceQuote(
  [
    { kind: "labor", description: "Demo vanity and floor", qty: 5, unit: "hr", unitCents: 7200, roomName: "Powder room" },
    { kind: "material", description: "36-inch oak vanity", qty: 1, unit: "ea", unitCents: 64000, roomName: "Powder room" },
    { kind: "material", description: "Porcelain floor tile", qty: 28, unit: "sq ft", unitCents: 850, roomName: "Powder room" },
    { kind: "labor", description: "Set tile and install vanity", qty: 7.5, unit: "hr", unitCents: 7800, roomName: "Powder room" },
  ],
  2000,
  825,
);
if (sample.subtotalCents !== 182300 || sample.markupCents !== 36460 || sample.taxCents !== 18048 || sample.totalCents !== 236808) {
  console.error(sample);
  throw new Error("Powder-room sample drifted from the published figures.");
}
console.log("Quote math checks passed.", sample.totalCents);
