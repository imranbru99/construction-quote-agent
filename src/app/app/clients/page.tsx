import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Flash } from "@/components/flash";
import { SubmitButton } from "@/components/submit-button";
import { requireContractor } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createClientAction } from "@/server/workspace-actions";

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const user = await requireContractor();
  const query = await searchParams;
  const clients = await prisma.client.findMany({
    where: { userId: user.id },
    include: { _count: { select: { projects: true } } },
    orderBy: { name: "asc" },
  });
  return (
    <div className="stack">
      <Flash notice={query.notice} error={query.error} />
      <div>
        <p className="kicker">Clients</p>
        <h1>People you price work for.</h1>
      </div>
      <div className="split">
        <div className="card table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Projects</th><th>Phone</th></tr></thead>
            <tbody>
              {clients.map((client) => (
                <tr key={client.id}>
                  <td><Link href={`/app/clients/${client.id}`}>{client.name}</Link></td>
                  <td>{client._count.projects}</td>
                  <td>{client.phone || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {clients.length === 0 ? <p>No clients yet.</p> : null}
        </div>
        <ActionForm action={createClientAction} className="card stack">
          <h2>New client</h2>
          <label className="field"><span>Name</span><input name="name" required /></label>
          <label className="field"><span>Email</span><input name="email" type="email" /></label>
          <label className="field"><span>Phone</span><input name="phone" /></label>
          <label className="field"><span>Billing address</span><input name="billingAddress" /></label>
          <label className="field"><span>Notes</span><textarea name="notes" /></label>
          <SubmitButton>Save client</SubmitButton>
        </ActionForm>
      </div>
    </div>
  );
}
