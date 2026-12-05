import Link from "next/link";
import { Flash } from "@/components/flash";
import { StatusPill } from "@/components/status-pill";
import { requireContractor } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const user = await requireContractor();
  const query = await searchParams;
  const projects = await prisma.project.findMany({
    where: { userId: user.id },
    include: { client: true, _count: { select: { lines: true, quotes: true } } },
    orderBy: { updatedAt: "desc" },
  });
  return (
    <div className="stack">
      <Flash notice={query.notice} error={query.error} />
      <div className="cluster" style={{ justifyContent: "space-between" }}>
        <div>
          <p className="kicker">Projects</p>
          <h1>Sites on the board.</h1>
        </div>
        <Link className="btn btn-primary" href="/app/projects/new">New project</Link>
      </div>
      <div className="card table-wrap">
        <table>
          <thead><tr><th>Project</th><th>Client</th><th>Status</th><th>Lines</th><th>Quotes</th></tr></thead>
          <tbody>
            {projects.map((project) => (
              <tr key={project.id}>
                <td><Link href={`/app/projects/${project.id}`}>{project.name}</Link><p className="fine">{project.siteAddress}</p></td>
                <td>{project.client.name}</td>
                <td><StatusPill status={project.status} /></td>
                <td><Link href={`/app/projects/${project.id}/lines`}>{project._count.lines}</Link></td>
                <td><Link href={`/app/projects/${project.id}/quote`}>{project._count.quotes}</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
        {projects.length === 0 ? <p>No projects yet.</p> : null}
      </div>
    </div>
  );
}
