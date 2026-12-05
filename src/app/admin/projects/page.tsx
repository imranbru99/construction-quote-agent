import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Flash } from "@/components/flash";
import { StatusPill } from "@/components/status-pill";
import { SubmitButton } from "@/components/submit-button";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { adminCreateProjectAction } from "@/server/directory-actions";

export default async function AdminProjectsPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  await requirePermission("projects.manage");
  const query = await searchParams;
  const [projects, clients] = await Promise.all([
    prisma.project.findMany({
      include: { client: true, user: true, _count: { select: { lines: true, quotes: true } } },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.client.findMany({ include: { user: true }, orderBy: { name: "asc" } }),
  ]);
  return (
    <div className="stack">
      <Flash notice={query.notice} error={query.error} />
      <div>
        <p className="kicker">Projects</p>
        <h1>Every site on the desk.</h1>
      </div>
      <div className="card table-wrap">
        <table>
          <thead><tr><th>Project</th><th>Contractor</th><th>Status</th><th>Lines</th><th>Quotes</th></tr></thead>
          <tbody>
            {projects.map((project) => (
              <tr key={project.id}>
                <td><Link href={`/admin/projects/${project.id}`}>{project.name}</Link><p className="fine">{project.client.name} · {project.siteAddress}</p></td>
                <td>{project.user.name}</td>
                <td><StatusPill status={project.status} /></td>
                <td>{project._count.lines}</td>
                <td>{project._count.quotes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ActionForm action={adminCreateProjectAction} className="card stack">
        <h2>New project</h2>
        <label className="field">
          <span>Client</span>
          <select name="clientId" defaultValue={clients[0]?.id}>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>{client.name} — {client.user.name}</option>
            ))}
          </select>
        </label>
        <label className="field"><span>Name</span><input name="name" required /></label>
        <label className="field"><span>Site address</span><input name="siteAddress" required /></label>
        <label className="field"><span>Notes</span><textarea name="notes" /></label>
        <SubmitButton>Create project</SubmitButton>
      </ActionForm>
    </div>
  );
}
