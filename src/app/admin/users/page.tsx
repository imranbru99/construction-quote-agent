import { ActionForm } from "@/components/action-form";
import { Flash } from "@/components/flash";
import { ConfirmButton, SubmitButton } from "@/components/submit-button";
import { requirePermission } from "@/lib/auth";
import { canDeleteUsers } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { createUserAction, deleteUserAction, updateUserAction } from "@/server/admin-actions";

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const actor = await requirePermission("users.read");
  const query = await searchParams;
  const [users, roles] = await Promise.all([
    prisma.user.findMany({ include: { role: true }, orderBy: { email: "asc" } }),
    prisma.role.findMany({ orderBy: { name: "asc" } }),
  ]);
  const allowDelete = canDeleteUsers(actor);
  const canWrite = actor.role.permissions.some((row) => row.permission.key === "users.write");
  return (
    <div className="stack">
      <Flash notice={query.notice} error={query.error} />
      <div>
        <p className="kicker">Users</p>
        <h1>Accounts</h1>
        {allowDelete ? null : <p className="muted">Staff can update accounts. Only an administrator can delete one.</p>}
      </div>
      {users.map((user) => (
        <article key={user.id} className="card stack">
          <div className="cluster" style={{ justifyContent: "space-between" }}>
            <strong>{user.name}</strong>
            <span className="fine">{user.email} · {user.role.name}{user.active ? "" : " · disabled"}</span>
          </div>
          {canWrite ? (
            <ActionForm action={updateUserAction} className="form-grid">
              <input type="hidden" name="id" value={user.id} />
              <label className="field"><span>Name</span><input name="name" defaultValue={user.name} required /></label>
              <label className="field"><span>Email</span><input name="email" type="email" defaultValue={user.email} required /></label>
              <label className="field"><span>Phone</span><input name="phone" defaultValue={user.phone} /></label>
              <label className="field"><span>Company</span><input name="company" defaultValue={user.companyName} /></label>
              <label className="field">
                <span>Role</span>
                <select name="roleId" defaultValue={user.roleId} disabled={actor.role.name !== "ADMIN" && user.role.name === "ADMIN"}>
                  {roles.map((role) => (
                    <option key={role.id} value={role.id} disabled={actor.role.name !== "ADMIN" && role.name === "ADMIN"}>{role.name}</option>
                  ))}
                </select>
              </label>
              <label className="field"><span>New password</span><input name="password" type="password" placeholder="Leave blank to keep" /></label>
              <label className="cluster"><input type="checkbox" name="active" defaultChecked={user.active} /> Active</label>
              <SubmitButton>Save account</SubmitButton>
            </ActionForm>
          ) : null}
          {allowDelete ? (
            <form action={deleteUserAction}>
              <input type="hidden" name="id" value={user.id} />
              <ConfirmButton message={`Delete ${user.email}?`}>Delete user</ConfirmButton>
            </form>
          ) : null}
        </article>
      ))}
      {canWrite ? (
        <ActionForm action={createUserAction} className="card stack">
          <h2>New account</h2>
          <div className="form-grid">
            <label className="field"><span>Name</span><input name="name" required /></label>
            <label className="field"><span>Email</span><input name="email" type="email" required /></label>
            <label className="field"><span>Password</span><input name="password" type="password" required /></label>
            <label className="field"><span>Phone</span><input name="phone" /></label>
            <label className="field"><span>Company</span><input name="company" /></label>
            <label className="field">
              <span>Role</span>
              <select name="roleId" defaultValue={roles.find((role) => role.name === "USER")?.id}>
                {roles.map((role) => (
                  <option key={role.id} value={role.id} disabled={actor.role.name !== "ADMIN" && role.name === "ADMIN"}>{role.name}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="cluster"><input type="checkbox" name="active" defaultChecked /> Active</label>
          <SubmitButton>Create account</SubmitButton>
        </ActionForm>
      ) : null}
    </div>
  );
}
