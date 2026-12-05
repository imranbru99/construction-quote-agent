import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About",
  description: "Northspan Quote is a quoting desk for remodel contractors who price a job from the rooms they just walked.",
};

export default function AboutPage() {
  return (
    <article className="wrap section prose">
      <p className="kicker">About</p>
      <h1>A quoting desk for people who still walk the job.</h1>
      <p>
        Northspan Quote started from a familiar mess: a notebook from the site, a spreadsheet that drifted overnight, and a total the client could not trace back to a room. The product keeps the walk in one place. Rooms hold the labor and material lines. A calculator prices them in integer cents. A template writes the letter from those saved facts.
      </p>
      <h2>Who it is for</h2>
      <p>
        Contractors run their own clients, projects, and quotes. Estimators on the staff desk can review every project, run the job queue, and export quotes. Administrators manage accounts, roles, and the quote writer switch. Staff cannot edit roles or delete users.
      </p>
      <h2>What it refuses to do</h2>
      <p>
        Northspan Quote does not collect payment, store card numbers, or invent allowances the walk did not record. If the quote writer is turned off, the totals are still calculated and saved, and the customer letter waits until the flag is on again.
      </p>
      <p>
        Sales tax and markup are the rates the contractor enters. The software applies them in a fixed order: markup on the combined subtotal, then tax on subtotal plus markup. It does not decide which local tax applies to a site.
      </p>
    </article>
  );
}
