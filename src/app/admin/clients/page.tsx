import { ActionForm } from "@/components/action-form";
import { Flash } from "@/components/flash";
import { ConfirmButton, SubmitButton } from "@/components/submit-button";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { adminDeleteClientAction, adminSaveClientAction } from "@/server/directory-actions";

export default async function AdminClientsPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  await requirePermission("clients.manage");
  const query = await searchParams;
  const [clients, contractors] = await Promise.all([
    prisma.client.findMany({ include: { user: true, _count: { select: { projects: true } } }, orderBy: { name: "asc" } }),
    prisma.user.findMany({ where: { role: { name: "USER" } }, orderBy: { name: "asc" } }),
  ]);
  return (
    <div className="stack">
      <Flash notice={query.notice} error={query.error} />
      <div>
        <p className="kicker">Clients</p>
        <h1>Every client on the desk.</h1>
      </div>
      {clients.map((client) => (
        <article key={client.id} className="card stack">
          <p className="fine">{client._count.projects} projects · {client.user.name}</p>
          <ActionForm action={adminSaveClientAction} className="form-grid">
            <input type="hidden" name="id" value={client.id} />
            <label className="field">
              <span>Contractor</span>
              <select name="userId" defaultValue={client.userId}>
                {contractors.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}
              </select>
            </label>
            <label className="field"><span>Name</span><input name="name" defaultValue={client.name} required /></label>
            <label className="field"><span>Email</span><input name="email" defaultValue={client.email} /></label>
            <label className="field"><span>Phone</span><input name="phone" defaultValue={client.phone} /></label>
            <label className="field"><span>Billing address</span><input name="billingAddress" defaultValue={client.billingAddress} /></label>
            <label className="field"><span>Notes</span><textarea name="notes" defaultValue={client.notes} /></label>
            <SubmitButton>Save client</SubmitButton>
          </ActionForm>
          <form action={adminDeleteClientAction}>
            <input type="hidden" name="id" value={client.id} />
            <ConfirmButton message="Delete this client if they have no projects?">Delete client</ConfirmButton>
          </form>
        </article>
      ))}
      <ActionForm action={adminSaveClientAction} className="card stack">
        <h2>New client</h2>
        <label className="field">
          <span>Contractor</span>
          <select name="userId" defaultValue={contractors[0]?.id}>
            {contractors.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}
          </select>
        </label>
        <label className="field"><span>Name</span><input name="name" required /></label>
        <label className="field"><span>Email</span><input name="email" /></label>
        <label className="field"><span>Phone</span><input name="phone" /></label>
        <label className="field"><span>Billing address</span><input name="billingAddress" /></label>
        <label className="field"><span>Notes</span><textarea name="notes" /></label>
        <SubmitButton>Create client</SubmitButton>
      </ActionForm>
    </div>
  );
}
