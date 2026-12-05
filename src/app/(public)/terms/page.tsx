import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms", description: "Terms for using the Northspan Quote quoting desk." };

export default function TermsPage() {
  return (
    <article className="wrap section prose">
      <p className="kicker">Terms</p>
      <h1>Use the desk for quotes you can stand behind.</h1>
      <p>
        Northspan Quote provides software that stores walkthroughs and calculates quote totals from the lines, markup, and tax rate you enter. You are responsible for the quantities, prices, license statements, and tax rate on each quote. The customer letter is a rendering of those saved facts.
      </p>
      <p>
        The product does not collect payment and is not a merchant account, escrow service, or law firm. A quote is not a contract until the people involved accept it in writing. Published plan prices are informational.
      </p>
      <p>
        Do not use the desk to store payment card data, to impersonate another contractor, or to send a quote you know is unrelated to the recorded lines. Administrators may disable an account that is misused. Staff accounts cannot delete users or edit roles.
      </p>
      <p>
        The service is provided as a local application you run. Keep the JWT secret private before you put a workspace on a public network. These terms are the product rules for this app, not a substitute for a construction contract.
      </p>
    </article>
  );
}
