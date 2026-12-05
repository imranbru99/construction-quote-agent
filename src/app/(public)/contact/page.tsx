import type { Metadata } from "next";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { contactAction } from "@/server/contact-actions";

export const metadata: Metadata = {
  title: "Contact",
  description: "Write to the Northspan Quote desk about quoting workflows, staff seats, or a workspace question.",
};

export default function ContactPage() {
  return (
    <article className="wrap section split">
      <div className="prose">
        <p className="kicker">Contact</p>
        <h1>Tell us about the jobs you price.</h1>
        <p>
          Questions about rooms, markup, or staff access come to the desk as a saved message. We reply by email. This form does not start a paid plan.
        </p>
        <p>Email hello@northspan.test if you already know what you need.</p>
      </div>
      <ActionForm action={contactAction} className="card stack">
        <div className="hp" aria-hidden="true">
          <label htmlFor="company_website">Company website</label>
          <input id="company_website" name="company_website" tabIndex={-1} autoComplete="off" />
        </div>
        <label className="field"><span>Name</span><input name="name" required autoComplete="name" /></label>
        <label className="field"><span>Email</span><input name="email" type="email" required autoComplete="email" /></label>
        <label className="field"><span>Phone</span><input name="phone" autoComplete="tel" /></label>
        <label className="field"><span>Company</span><input name="company" autoComplete="organization" /></label>
        <label className="field"><span>Subject</span><input name="subject" required /></label>
        <label className="field"><span>Message</span><textarea name="message" required /></label>
        <SubmitButton>Send message</SubmitButton>
      </ActionForm>
    </article>
  );
}
