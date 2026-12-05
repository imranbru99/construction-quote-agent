import Link from "next/link";
import { Flash } from "@/components/flash";
import { StatusPill } from "@/components/status-pill";
import { requireContractor } from "@/lib/auth";
import { dateTime, money } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { markNotificationReadAction } from "@/server/account-actions";

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const user = await requireContractor();
  const query = await searchParams;
  const [clientCount, projects, quotes, notifications, accepted] = await Promise.all([
    prisma.client.count({ where: { userId: user.id } }),
    prisma.project.findMany({
      where: { userId: user.id },
      include: { client: true },
      orderBy: { updatedAt: "desc" },
      take: 6,
    }),
    prisma.quote.count({ where: { project: { userId: user.id } } }),
    prisma.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.quote.aggregate({ where: { status: "accepted", project: { userId: user.id } }, _sum: { totalCents: true } }),
  ]);
  const open = projects.filter((project) => project.status === "draft" || project.status === "sent").length;
  return (
    <div className="stack">
      <Flash notice={query.notice} error={query.error} />
      <div>
        <p className="kicker">Dashboard</p>
        <h1>Good to see you, {user.name.split(" ")[0]}.</h1>
      </div>
      <section className="stat-row">
        <article className="stat"><span className="fine">Clients</span><strong>{clientCount}</strong></article>
        <article className="stat"><span className="fine">Open projects</span><strong>{open}</strong></article>
        <article className="stat"><span className="fine">Quotes</span><strong>{quotes}</strong></article>
        <article className="stat"><span className="fine">Accepted</span><strong>{money(accepted._sum.totalCents ?? 0)}</strong></article>
      </section>
      <section className="split">
        <div className="card stack">
          <div className="cluster" style={{ justifyContent: "space-between" }}>
            <h2>Projects</h2>
            <Link className="btn btn-small" href="/app/projects/new">New project</Link>
          </div>
          {projects.length === 0 ? <p>No projects yet. Add a client, then walk a site.</p> : null}
          {projects.map((project) => (
            <div key={project.id} className="cluster" style={{ justifyContent: "space-between" }}>
              <div>
                <Link href={`/app/projects/${project.id}`}><strong>{project.name}</strong></Link>
                <p className="fine">{project.client.name}</p>
              </div>
              <StatusPill status={project.status} />
            </div>
          ))}
        </div>
        <div className="card stack">
          <h2>Notifications</h2>
          {notifications.length === 0 ? <p className="muted">Quote builds will show up here.</p> : null}
          {notifications.map((note) => (
            <article key={note.id} className="stack">
              <strong>{note.title}</strong>
              <p>{note.body}</p>
              <p className="fine">{dateTime(note.createdAt)}{note.read ? " · read" : ""}</p>
              <div className="cluster">
                {note.href ? <Link className="btn btn-small" href={note.href}>Open</Link> : null}
                {note.read ? null : (
                  <form action={markNotificationReadAction}>
                    <input type="hidden" name="id" value={note.id} />
                    <button className="btn btn-small" type="submit">Mark read</button>
                  </form>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
