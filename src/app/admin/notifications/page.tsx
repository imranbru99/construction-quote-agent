import { ActionForm } from "@/components/action-form";
import { Flash } from "@/components/flash";
import { ConfirmButton, SubmitButton } from "@/components/submit-button";
import { requirePermission } from "@/lib/auth";
import { dateTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { deleteNotificationAction, sendNotificationAction } from "@/server/admin-actions";

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  await requirePermission("notifications.manage");
  const query = await searchParams;
  const [notes, users] = await Promise.all([
    prisma.notification.findMany({ include: { user: true }, orderBy: { createdAt: "desc" }, take: 100 }),
    prisma.user.findMany({ orderBy: { name: "asc" } }),
  ]);
  return (
    <div className="stack">
      <Flash notice={query.notice} error={query.error} />
      <div>
        <p className="kicker">Notifications</p>
        <h1>Messages on the desk.</h1>
      </div>
      <ActionForm action={sendNotificationAction} className="card stack">
        <h2>Send</h2>
        <label className="field">
          <span>Recipient</span>
          <select name="userId" defaultValue={users[0]?.id}>
            {users.map((user) => <option key={user.id} value={user.id}>{user.name} · {user.email}</option>)}
          </select>
        </label>
        <label className="field"><span>Title</span><input name="title" required /></label>
        <label className="field"><span>Message</span><textarea name="body" required /></label>
        <label className="field"><span>Link</span><input name="href" placeholder="/app" /></label>
        <SubmitButton>Send notification</SubmitButton>
      </ActionForm>
      {notes.map((note) => (
        <article key={note.id} className="card cluster" style={{ justifyContent: "space-between" }}>
          <div>
            <strong>{note.title}</strong>
            <p>{note.body}</p>
            <p className="fine">{note.user.email} · {dateTime(note.createdAt)}{note.read ? " · read" : ""}</p>
          </div>
          <form action={deleteNotificationAction}>
            <input type="hidden" name="id" value={note.id} />
            <ConfirmButton message="Delete this notification?">Delete</ConfirmButton>
          </form>
        </article>
      ))}
    </div>
  );
}
