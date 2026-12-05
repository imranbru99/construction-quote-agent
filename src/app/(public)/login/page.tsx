import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { getCurrentUser, homeFor } from "@/lib/auth";
import { loginAction } from "@/server/auth-actions";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const user = await getCurrentUser();
  if (user) redirect(homeFor(user.role.name));
  const query = await searchParams;
  const next = query.next ?? "";
  return (
    <article className="wrap section split">
      <div className="prose">
        <p className="kicker">Sign in</p>
        <h1>Open the quoting desk.</h1>
        <p>Local demo accounts:</p>
        <ul>
          <li>admin@quotes.test / Admin12345!</li>
          <li>staff@quotes.test / Staff12345!</li>
          <li>user@quotes.test / User12345!</li>
        </ul>
      </div>
      <ActionForm action={loginAction} className="card stack">
        <input type="hidden" name="next" value={next} />
        <label className="field"><span>Email</span><input name="email" type="email" required autoComplete="username" /></label>
        <label className="field"><span>Password</span><input name="password" type="password" required autoComplete="current-password" /></label>
        <SubmitButton>Sign in</SubmitButton>
      </ActionForm>
    </article>
  );
}
