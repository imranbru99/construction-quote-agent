import Link from "next/link";
import { BarList } from "@/components/bar-list";
import { requireDesk } from "@/lib/auth";
import { STATUSES, statusLabel } from "@/lib/constants";
import { money } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { shopSettings } from "@/lib/settings";

export default async function AdminHomePage() {
  const user = await requireDesk();
  const [projects, quotes, jobs, settings, recent] = await Promise.all([
    prisma.project.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.quote.groupBy({ by: ["status"], _count: { _all: true }, _sum: { totalCents: true } }),
    prisma.job.groupBy({ by: ["status"], _count: { _all: true } }),
    shopSettings(),
    prisma.quote.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { project: { include: { client: true } } },
    }),
  ]);
  const projectRows = STATUSES.map((status) => ({
    label: statusLabel(status),
    value: projects.find((row) => row.status === status)?._count._all ?? 0,
    display: String(projects.find((row) => row.status === status)?._count._all ?? 0),
  }));
  const quoteRows = STATUSES.map((status) => {
    const row = quotes.find((item) => item.status === status);
    return {
      label: statusLabel(status),
      value: row?._sum.totalCents ?? 0,
      display: money(row?._sum.totalCents ?? 0),
    };
  });
  const jobRows = ["pending", "running", "completed", "failed"].map((status) => ({
    label: status,
    value: jobs.find((row) => row.status === status)?._count._all ?? 0,
    display: String(jobs.find((row) => row.status === status)?._count._all ?? 0),
  }));
  return (
    <div className="stack">
      <div>
        <p className="kicker">Overview</p>
        <h1>Desk for {user.name}</h1>
        <p className="muted">Quote writer is {settings.quoteWriterEnabled ? "on" : "off"}.</p>
      </div>
      <div className="card-grid">
        <BarList title="Projects by status" rows={projectRows} />
        <BarList title="Quote dollars by status" rows={quoteRows} />
        <BarList title="Job queue" rows={jobRows} />
      </div>
      <section className="card stack">
        <div className="cluster" style={{ justifyContent: "space-between" }}>
          <h2>Recent quotes</h2>
          <Link className="btn btn-small" href="/admin/quotes/export">Export CSV</Link>
        </div>
        {recent.map((quote) => (
          <div key={quote.id} className="cluster" style={{ justifyContent: "space-between" }}>
            <Link href={`/admin/projects/${quote.projectId}`}>
              Quote {String(quote.number).padStart(4, "0")} · {quote.project.name}
            </Link>
            <span>{money(quote.totalCents)} · {quote.project.client.name}</span>
          </div>
        ))}
        {recent.length === 0 ? <p>No quotes yet. A pending QUOTE_BUILD job can be run from Jobs.</p> : null}
      </section>
    </div>
  );
}
