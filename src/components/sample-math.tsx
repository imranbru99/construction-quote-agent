import { bpsLabel, money, qtyLabel } from "@/lib/format";
import { priceQuote } from "@/lib/quote-math";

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

export function SampleMath() {
  return (
    <article className="paper stack">
      <p className="kicker">Worked example</p>
      <h2>Powder room, priced by the same calculator.</h2>
      <p className="muted">Markup {bpsLabel(sample.markupBps)} on the subtotal, then tax {bpsLabel(sample.taxRateBps)} on subtotal plus markup.</p>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Line</th>
              <th>Qty</th>
              <th>Unit</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {sample.lines.map((line) => (
              <tr key={line.description}>
                <td>
                  {line.kind === "labor" ? "Labor" : "Material"} · {line.description}
                </td>
                <td>
                  {qtyLabel(line.qty)} {line.unit}
                </td>
                <td>{money(line.unitCents)}</td>
                <td>{money(line.lineCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="totals">
        <div><span>Subtotal</span><span>{money(sample.subtotalCents)}</span></div>
        <div><span>Markup</span><span>{money(sample.markupCents)}</span></div>
        <div><span>Tax</span><span>{money(sample.taxCents)}</span></div>
        <div className="grand"><span>Total</span><span>{money(sample.totalCents)}</span></div>
      </div>
    </article>
  );
}
