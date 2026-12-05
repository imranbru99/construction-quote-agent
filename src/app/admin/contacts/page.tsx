import { Flash } from "@/components/flash";
import { ConfirmButton } from "@/components/submit-button";
import { requirePermission } from "@/lib/auth";
import { dateTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { deleteContactAction } from "@/server/admin-actions";

export default async function ContactsPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  await requirePermission("messages.read");
  const query = await searchParams;
  const messages = await prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <div className="stack">
      <Flash notice={query.notice} error={query.error} />
      <div>
        <p className="kicker">Messages</p>
        <h1>Contact form</h1>
      </div>
      {messages.length === 0 ? <p>No messages yet.</p> : null}
      {messages.map((message) => (
        <article key={message.id} className="card stack">
          <h2>{message.subject}</h2>
          <p>{message.body}</p>
          <p className="fine">{message.name} · {message.email}{message.phone ? ` · ${message.phone}` : ""}{message.company ? ` · ${message.company}` : ""} · {dateTime(message.createdAt)}</p>
          <form action={deleteContactAction}>
            <input type="hidden" name="id" value={message.id} />
            <ConfirmButton message="Delete this message?">Delete message</ConfirmButton>
          </form>
        </article>
      ))}
    </div>
  );
}
