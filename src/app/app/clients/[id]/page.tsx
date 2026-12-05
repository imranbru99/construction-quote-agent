import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Flash } from "@/components/flash";
import { StatusPill } from "@/components/status-pill";
import { ConfirmButton, SubmitButton } from "@/components/submit-button";
import { loadOwnClient } from "@/lib/access";
import { deleteClientAction, updateClientAction } from "@/server/workspace-actions";

export default async function ClientDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string; error?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const { client } = await loadOwnClient(id);
  return (
    <div className="stack">
      <Flash notice={query.notice} error={query.error} />
      <p className="kicker">Client</p>
      <h1>{client.name}</h1>
      <div className="split">
        <ActionForm action={updateClientAction} className="card stack">
          <input type="hidden" name="id" value={client.id} />
          <label className="field"><span>Name</span><input name="name" defaultValue={client.name} required /></label>
          <label className="field"><span>Email</span><input name="email" type="email" defaultValue={client.email} /></label>
          <label className="field"><span>Phone</span><input name="phone" defaultValue={client.phone} /></label>
          <label className="field"><span>Billing address</span><input name="billingAddress" defaultValue={client.billingAddress} /></label>
          <label className="field"><span>Notes</span><textarea name="notes" defaultValue={client.notes} /></label>
          <SubmitButton>Save client</SubmitButton>
        </ActionForm>
        <div className="stack">
          <section className="card stack">
            <div className="cluster" style={{ justifyContent: "space-between" }}>
              <h2>Projects</h2>
              <Link className="btn btn-small" href="/app/projects/new">New project</Link>
            </div>
            {client.projects.length === 0 ? <p className="muted">No projects for this client yet.</p> : null}
            {client.projects.map((project) => (
              <div key={project.id} className="cluster" style={{ justifyContent: "space-between" }}>
                <Link href={`/app/projects/${project.id}`}>{project.name}</Link>
                <StatusPill status={project.status} />
              </div>
            ))}
          </section>
          <form action={deleteClientAction}>
            <input type="hidden" name="id" value={client.id} />
            <ConfirmButton message="Delete this client? Projects must already be gone.">Delete client</ConfirmButton>
          </form>
        </div>
      </div>
    </div>
  );
}
