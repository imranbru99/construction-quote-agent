import Link from "next/link";
import { StatusPill } from "@/components/status-pill";
import { requireDesk } from "@/lib/auth";
import { dateTime, money } from "@/lib/format";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export default async function QuotesPage() {
  const user = await requireDesk();
  const quotes = await prisma.quote.findMany({
    orderBy: { createdAt: "desc" },
    include: { project: { include: { client: true, user: true } } },
  });
  return (
    <div className="stack">
      <div className="cluster" style={{ justifyContent: "space-between" }}>
        <div>
          <p className="kicker">Quotes</p>
          <h1>Saved totals.</h1>
        </div>
        {hasPermission(user, "quotes.export") ? <Link className="btn btn-primary" href="/admin/quotes/export">Export CSV</Link> : null}
      </div>
      <div className="card table-wrap">
        <table>
          <thead>
            <tr><th>Quote</th><th>Project</th><th>Status</th><th>Subtotal</th><th>Tax</th><th>Total</th><th>When</th></tr>
          </thead>
          <tbody>
            {quotes.map((quote) => (
              <tr key={quote.id}>
                <td>{String(quote.number).padStart(4, "0")}</td>
                <td><Link href={`/admin/projects/${quote.projectId}/quote`}>{quote.project.name}</Link><p className="fine">{quote.project.client.name} · {quote.project.user.name}</p></td>
                <td><StatusPill status={quote.status} /></td>
                <td>{money(quote.subtotalCents)}</td>
                <td>{money(quote.taxCents)}</td>
                <td>{money(quote.totalCents)}</td>
                <td>{dateTime(quote.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {quotes.length === 0 ? <p>No quotes yet.</p> : null}
      </div>
    </div>
  );
}
