import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { requireContractor } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createProjectAction } from "@/server/workspace-actions";

export default async function NewProjectPage() {
  const user = await requireContractor();
  const clients = await prisma.client.findMany({ where: { userId: user.id }, orderBy: { name: "asc" } });
  return (
    <div className="stack">
      <p className="kicker">New project</p>
      <h1>Start from the site address.</h1>
      {clients.length === 0 ? (
        <p className="banner banner-warn">Add a client before you open a project. <Link href="/app/clients">Go to clients</Link></p>
      ) : (
        <ActionForm action={createProjectAction} className="card stack" >
          <label className="field">
            <span>Client</span>
            <select name="clientId" defaultValue={clients[0]?.id}>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>{client.name}</option>
              ))}
            </select>
          </label>
          <label className="field"><span>Project name</span><input name="name" required placeholder="Shah kitchen remodel" /></label>
          <label className="field"><span>Site address</span><input name="siteAddress" required placeholder="418 Cedar Lane, Oak Park, IL" /></label>
          <label className="field"><span>Walk notes</span><textarea name="notes" placeholder="Access, occupied rooms, allowances still open." /></label>
          <SubmitButton>Create project</SubmitButton>
        </ActionForm>
      )}
    </div>
  );
}
