import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy", description: "How Northspan Quote stores accounts, quotes, and contact messages." };

export default function PrivacyPage() {
  return (
    <article className="wrap section prose">
      <p className="kicker">Privacy</p>
      <h1>What the desk keeps.</h1>
      <p>
        Northspan Quote stores the account you create: name, email, phone, company, contractor license if you enter one, and a password hash. Contractors also store clients, site addresses, rooms, line items, and quotes. Contact messages from the public form are saved so the desk can reply.
      </p>
      <p>
        Sign-in uses an httpOnly cookie that holds a signed token. The cookie is not readable by page scripts. The server checks it on contractor and desk pages. Failed sign-ins are written to the audit log with the email address so repeated attempts can be slowed down.
      </p>
      <p>
        Quote totals are stored in cents, along with the letter produced from those totals. Media uploads stay on this server and are available to signed-in users. Northspan Quote does not collect card numbers or bank details, and it does not sell account data.
      </p>
      <p>
        You can ask an administrator to correct or delete a contractor account that has no remaining clients. Public pages describe the product. They are not a promise of legal advice about tax or licensing.
      </p>
    </article>
  );
}
