import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { registerAction } from "@/server/auth-actions";

export const metadata: Metadata = { title: "Create account", robots: { index: false, follow: false } };

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user.role.name));
  return (
    <article className="wrap section split">
      <div className="prose">
        <p className="kicker">Register</p>
        <h1>Open a contractor workspace.</h1>
        <p>New accounts are contractors. They can add clients, walk a project room by room, and build quotes. Staff and administrator seats are created from the desk.</p>
        <p>Already registered? <Link href="/login">Sign in</Link>.</p>
      </div>
      <ActionForm action={registerAction} className="card stack">
        <div className="hp" aria-hidden="true">
          <label htmlFor="company_website">Company website</label>
          <input id="company_website" name="company_website" tabIndex={-1} autoComplete="off" />
        </div>
        <label className="field"><span>Your name</span><input name="name" required autoComplete="name" /></label>
        <label className="field"><span>Company</span><input name="company" autoComplete="organization" /></label>
        <label className="field"><span>Phone</span><input name="phone" autoComplete="tel" /></label>
        <label className="field"><span>Email</span><input name="email" type="email" required autoComplete="email" /></label>
        <label className="field"><span>Password</span><input name="password" type="password" required autoComplete="new-password" /></label>
        <label className="field"><span>Confirm password</span><input name="confirm" type="password" required autoComplete="new-password" /></label>
        <SubmitButton>Create account</SubmitButton>
      </ActionForm>
    </article>
  );
}
