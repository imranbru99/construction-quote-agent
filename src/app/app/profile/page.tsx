import { ActionForm } from "@/components/action-form";
import { Flash } from "@/components/flash";
import { SubmitButton } from "@/components/submit-button";
import { requireContractor } from "@/lib/auth";
import { changePasswordAction, updateProfileAction } from "@/server/account-actions";

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const user = await requireContractor();
  const query = await searchParams;
  return (
    <div className="stack">
      <Flash notice={query.notice} error={query.error} />
      <div>
        <p className="kicker">Profile</p>
        <h1>{user.name}</h1>
        <p className="muted">The company name and license print on the customer letter.</p>
      </div>
      <div className="split">
        <ActionForm action={updateProfileAction} className="card stack">
          <label className="field"><span>Name</span><input name="name" defaultValue={user.name} required /></label>
          <label className="field"><span>Email</span><input name="email" type="email" defaultValue={user.email} required /></label>
          <label className="field"><span>Phone</span><input name="phone" defaultValue={user.phone} /></label>
          <label className="field"><span>Company</span><input name="companyName" defaultValue={user.companyName} /></label>
          <label className="field"><span>License number</span><input name="licenseNo" defaultValue={user.licenseNo} /></label>
          <SubmitButton>Save profile</SubmitButton>
        </ActionForm>
        <ActionForm action={changePasswordAction} className="card stack">
          <h2>Password</h2>
          <label className="field"><span>Current password</span><input name="current" type="password" required /></label>
          <label className="field"><span>New password</span><input name="password" type="password" required /></label>
          <label className="field"><span>Confirm</span><input name="confirm" type="password" required /></label>
          <SubmitButton>Update password</SubmitButton>
        </ActionForm>
      </div>
    </div>
  );
}
