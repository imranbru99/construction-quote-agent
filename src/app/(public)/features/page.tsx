import type { Metadata } from "next";
import { SampleMath } from "@/components/sample-math";

export const metadata: Metadata = {
  title: "Features",
  description: "Rooms, labor and material lines, integer-cent totals, a quote letter, and a job queue.",
};

export default function FeaturesPage() {
  return (
    <article className="wrap section stack">
      <div className="prose">
        <p className="kicker">Features</p>
        <h1>The number and the letter come from the same lines.</h1>
        <p>
          A project has a site address and a status: draft, sent, accepted, or declined. Rooms group the work. Each line is labor or material, with a description, a quantity to three decimal places, a unit, and a unit price stored in cents.
        </p>
        <h2>Integer cents</h2>
        <p>
          Line totals multiply quantity by unit price and round to the nearest cent. Markup is a basis-point rate applied to the subtotal. Tax is a basis-point rate applied after markup. The quote record stores subtotal, tax, and total as integers so a later screen cannot retype the math.
        </p>
        <h2>Quote writer</h2>
        <p>
          The QUOTE_BUILD job reads the saved lines, runs the calculator, and, when the quoteWriterEnabled setting is true, fills the customer letter from the project, the client, the rooms, and the totals. You can run that queue from the project, from the admin jobs page, or with npm run jobs.
        </p>
        <h2>Desk controls</h2>
        <p>
          Roles and permissions live in the database. Audit rows record sign-ins, quote builds, and setting changes. Quotes export to CSV in cents. Notifications tell the contractor when a quote is ready.
        </p>
      </div>
      <SampleMath />
    </article>
  );
}
