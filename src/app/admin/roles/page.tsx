import { ActionForm } from "@/components/action-form";
import { Flash } from "@/components/flash";
import { ConfirmButton, SubmitButton } from "@/components/submit-button";
import { requireDesk } from "@/lib/auth";
import { PERMISSIONS, canEditRoles } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { createRoleAction, deleteRoleAction, updateRoleAction } from "@/server/admin-actions";

export default async function RolesPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const actor = await requireDesk();
  const query = await searchParams;
  const roles = await prisma.role.findMany({
    include: { permissions: { include: { permission: true } }, _count: { select: { users: true } } },
    orderBy: { name: "asc" },
  });
  const editable = canEditRoles(actor);
  return (
    <div className="stack">
      <Flash notice={query.notice} error={query.error} />
      <div>
        <p className="kicker">Roles</p>
        <h1>Permissions on the desk.</h1>
        {editable ? null : <p className="banner banner-warn">Staff can read roles. Only an administrator can edit them.</p>}
      </div>
      {roles.map((role) => {
        const keys = new Set(role.permissions.map((row) => row.permission.key));
        return (
          <article key={role.id} className="card stack">
            <div className="cluster" style={{ justifyContent: "space-between" }}>
              <h2>{role.name}</h2>
              <span className="fine">{role._count.users} people{role.system ? " · built in" : ""}</span>
            </div>
            {editable ? (
              <ActionForm action={updateRoleAction} className="stack">
                <input type="hidden" name="id" value={role.id} />
                <label className="field"><span>Description</span><input name="description" defaultValue={role.description} required /></label>
                <div className="form-grid">
                  {PERMISSIONS.map(([key, description]) => {
                    const locked = role.name === "ADMIN" || (role.name === "STAFF" && (key === "users.delete" || key === "roles.manage"));
                    return (
                      <label key={key} className="cluster">
                        <input type="checkbox" name="perm" value={key} defaultChecked={role.name === "ADMIN" ? true : keys.has(key)} disabled={locked} />
                        <span>{key}<br /><span className="fine">{description}</span></span>
                      </label>
                    );
                  })}
                </div>
                <SubmitButton>Save role</SubmitButton>
              </ActionForm>
            ) : (
              <p>{role.description}</p>
            )}
            {editable && !role.system ? (
              <form action={deleteRoleAction}>
                <input type="hidden" name="id" value={role.id} />
                <ConfirmButton message={`Delete the ${role.name} role?`}>Delete role</ConfirmButton>
              </form>
            ) : null}
          </article>
        );
      })}
      {editable ? (
        <ActionForm action={createRoleAction} className="card stack">
          <h2>New role</h2>
          <label className="field"><span>Name</span><input name="name" placeholder="ESTIMATOR" required /></label>
          <label className="field"><span>Description</span><input name="description" required /></label>
          <div className="form-grid">
            {PERMISSIONS.map(([key, description]) => (
              <label key={key} className="cluster">
                <input type="checkbox" name="perm" value={key} />
                <span>{key}<br /><span className="fine">{description}</span></span>
              </label>
            ))}
          </div>
          <SubmitButton>Create role</SubmitButton>
        </ActionForm>
      ) : null}
    </div>
  );
}
