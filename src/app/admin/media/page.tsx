import { ActionForm } from "@/components/action-form";
import { Flash } from "@/components/flash";
import { ConfirmButton, SubmitButton } from "@/components/submit-button";
import { requirePermission } from "@/lib/auth";
import { dateTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { deleteMediaAction, uploadMediaAction } from "@/server/content-actions";

export default async function MediaPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  await requirePermission("media.manage");
  const query = await searchParams;
  const assets = await prisma.mediaAsset.findMany({ orderBy: { createdAt: "desc" }, include: { uploadedBy: true } });
  return (
    <div className="stack">
      <Flash notice={query.notice} error={query.error} />
      <div>
        <p className="kicker">Media</p>
        <h1>Files kept on this server.</h1>
      </div>
      <ActionForm action={uploadMediaAction} className="card stack">
        <label className="field"><span>File</span><input name="file" type="file" accept="image/png,image/jpeg,image/webp,application/pdf" required /></label>
        <label className="field"><span>Description</span><input name="alt" required placeholder="Kitchen elevation sketch" /></label>
        <SubmitButton>Upload file</SubmitButton>
      </ActionForm>
      {assets.map((asset) => (
        <article key={asset.id} className="card cluster" style={{ justifyContent: "space-between" }}>
          <div>
            <a href={asset.url}><strong>{asset.filename}</strong></a>
            <p>{asset.alt}</p>
            <p className="fine">{asset.mimeType} · {asset.size} bytes · {dateTime(asset.createdAt)}{asset.uploadedBy ? ` · ${asset.uploadedBy.name}` : ""}</p>
          </div>
          <form action={deleteMediaAction}>
            <input type="hidden" name="id" value={asset.id} />
            <ConfirmButton message="Delete this file?">Delete file</ConfirmButton>
          </form>
        </article>
      ))}
    </div>
  );
}
