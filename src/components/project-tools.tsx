import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { ActionForm } from "@/components/action-form";
import { PrintButton } from "@/components/print-button";
import { StatusPill } from "@/components/status-pill";
import { ConfirmButton, SubmitButton } from "@/components/submit-button";
import type { projectInclude } from "@/lib/access";
import { STATUSES } from "@/lib/constants";
import { bpsInput, bpsLabel, money, qtyLabel } from "@/lib/format";
import { centsToInput } from "@/lib/parse";
import {
  buildQuoteAction,
  deleteLineAction,
  deleteProjectAction,
  deleteRoomAction,
  saveLineAction,
  saveRoomAction,
  setQuoteStatusAction,
  updateProjectAction,
} from "@/server/workspace-actions";

type Detail = Prisma.ProjectGetPayload<{ include: typeof projectInclude }>;

export function ProjectTools({
  project,
  returnTo,
  writerEnabled,
  mode,
}: {
  project: Detail;
  returnTo: string;
  writerEnabled: boolean;
  mode: "overview" | "lines" | "quote" | "all";
}) {
  const showOverview = mode === "overview" || mode === "all";
  const showLines = mode === "lines" || mode === "all";
  const showQuote = mode === "quote" || mode === "all";
  const base = returnTo.replace(/\/(lines|quote)$/, "");

  return (
    <div className="stack">
      <header className="cluster" style={{ justifyContent: "space-between" }}>
        <div>
          <p className="kicker">{project.client.name}</p>
          <h1>{project.name}</h1>
          <p className="lede">{project.siteAddress}</p>
        </div>
        <StatusPill status={project.status} />
      </header>
      <div className="cluster no-print">
        <Link className="btn btn-small" href={base}>Overview</Link>
        <Link className="btn btn-small" href={`${base}/lines`}>Line items</Link>
        <Link className="btn btn-small" href={`${base}/quote`}>Generate quote</Link>
      </div>

      {showOverview ? (
        <section className="split">
          <ActionForm action={updateProjectAction} className="card stack">
            <h2>Project</h2>
            <input type="hidden" name="projectId" value={project.id} />
            <input type="hidden" name="returnTo" value={returnTo} />
            <label className="field"><span>Name</span><input name="name" defaultValue={project.name} required /></label>
            <label className="field"><span>Site address</span><input name="siteAddress" defaultValue={project.siteAddress} required /></label>
            <label className="field">
              <span>Status</span>
              <select name="status" defaultValue={project.status}>
                {STATUSES.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </label>
            <label className="field"><span>Notes from the walk</span><textarea name="notes" defaultValue={project.notes} /></label>
            <SubmitButton>Save project</SubmitButton>
          </ActionForm>
          <div className="stack">
            <section className="card stack" id="rooms">
              <h2>Rooms</h2>
              {project.rooms.map((room) => (
                <div key={room.id} className="cluster" style={{ justifyContent: "space-between" }}>
                  <ActionForm action={saveRoomAction} className="cluster">
                    <input type="hidden" name="projectId" value={project.id} />
                    <input type="hidden" name="roomId" value={room.id} />
                    <input type="hidden" name="returnTo" value={returnTo} />
                    <input name="name" defaultValue={room.name} aria-label={`Rename ${room.name}`} />
                    <SubmitButton className="btn btn-small">Rename</SubmitButton>
                  </ActionForm>
                  <form action={deleteRoomAction}>
                    <input type="hidden" name="projectId" value={project.id} />
                    <input type="hidden" name="roomId" value={room.id} />
                    <input type="hidden" name="returnTo" value={returnTo} />
                    <ConfirmButton message={`Delete ${room.name} and every line item in it?`}>Delete room</ConfirmButton>
                  </form>
                </div>
              ))}
              <ActionForm action={saveRoomAction} className="cluster">
                <input type="hidden" name="projectId" value={project.id} />
                <input type="hidden" name="returnTo" value={returnTo} />
                <input name="name" placeholder="Kitchen, bath, stair…" aria-label="New room name" required />
                <SubmitButton className="btn">Add room</SubmitButton>
              </ActionForm>
            </section>
            <form action={deleteProjectAction} className="no-print">
              <input type="hidden" name="projectId" value={project.id} />
              <ConfirmButton message="Delete this project, its rooms, line items, and quotes?">Delete project</ConfirmButton>
            </form>
          </div>
        </section>
      ) : null}

      {showLines ? (
        <section className="stack" id="lines">
          <div>
            <h2>Line items</h2>
            <p className="muted">Quantity times unit price, rounded to the nearest cent when the quote is built.</p>
          </div>
          {project.rooms.length === 0 ? (
            <p className="banner banner-warn">Add a room on the project overview before pricing work.</p>
          ) : (
            <ActionForm action={saveLineAction} className="card form-grid">
              <input type="hidden" name="projectId" value={project.id} />
              <input type="hidden" name="returnTo" value={returnTo} />
              <label className="field">
                <span>Room</span>
                <select name="roomId" defaultValue={project.rooms[0]?.id}>
                  {project.rooms.map((room) => (
                    <option key={room.id} value={room.id}>{room.name}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Kind</span>
                <select name="kind" defaultValue="labor">
                  <option value="labor">Labor</option>
                  <option value="material">Material</option>
                </select>
              </label>
              <label className="field" style={{ gridColumn: "1 / -1" }}>
                <span>Description</span>
                <input name="description" required placeholder="Install shaker base cabinets" />
              </label>
              <label className="field"><span>Quantity</span><input name="qty" required inputMode="decimal" placeholder="16" /></label>
              <label className="field"><span>Unit</span><input name="unit" required placeholder="hr" /></label>
              <label className="field"><span>Unit price (USD)</span><input name="unitPrice" required inputMode="decimal" placeholder="78.00" /></label>
              <div><SubmitButton>Add line item</SubmitButton></div>
            </ActionForm>
          )}
          {project.rooms.map((room) => {
            const lines = project.lines.filter((line) => line.roomId === room.id);
            return (
              <section key={room.id} className="card stack">
                <h3>{room.name}</h3>
                {lines.length === 0 ? <p className="muted">No priced work in this room yet.</p> : null}
                {lines.map((line) => (
                  <article key={line.id} className="stack" style={{ borderTop: "1px solid var(--line)", paddingTop: "0.8rem" }}>
                    <div className="cluster" style={{ justifyContent: "space-between" }}>
                      <p>
                        <strong>{line.kind === "labor" ? "Labor" : "Material"}.</strong> {line.description}
                      </p>
                      <p>{qtyLabel(line.qty)} {line.unit} × {money(line.unitCents)}</p>
                    </div>
                    <details>
                      <summary>Edit line</summary>
                      <ActionForm action={saveLineAction} className="form-grid" >
                        <input type="hidden" name="projectId" value={project.id} />
                        <input type="hidden" name="lineId" value={line.id} />
                        <input type="hidden" name="returnTo" value={returnTo} />
                        <label className="field">
                          <span>Room</span>
                          <select name="roomId" defaultValue={line.roomId}>
                            {project.rooms.map((item) => (
                              <option key={item.id} value={item.id}>{item.name}</option>
                            ))}
                          </select>
                        </label>
                        <label className="field">
                          <span>Kind</span>
                          <select name="kind" defaultValue={line.kind}>
                            <option value="labor">Labor</option>
                            <option value="material">Material</option>
                          </select>
                        </label>
                        <label className="field" style={{ gridColumn: "1 / -1" }}>
                          <span>Description</span>
                          <input name="description" defaultValue={line.description} required />
                        </label>
                        <label className="field"><span>Quantity</span><input name="qty" defaultValue={qtyLabel(line.qty)} required /></label>
                        <label className="field"><span>Unit</span><input name="unit" defaultValue={line.unit} required /></label>
                        <label className="field"><span>Unit price (USD)</span><input name="unitPrice" defaultValue={centsToInput(line.unitCents)} required /></label>
                        <SubmitButton>Update line</SubmitButton>
                      </ActionForm>
                    </details>
                    <form action={deleteLineAction}>
                      <input type="hidden" name="projectId" value={project.id} />
                      <input type="hidden" name="lineId" value={line.id} />
                      <input type="hidden" name="returnTo" value={returnTo} />
                      <ConfirmButton message="Delete this line item?">Delete line</ConfirmButton>
                    </form>
                  </article>
                ))}
              </section>
            );
          })}
        </section>
      ) : null}

      {showQuote ? (
        <section className="stack" id="quote">
          <div>
            <h2>Generate quote</h2>
            <p className="muted">
              Building a quote enqueues a QUOTE_BUILD job and runs it. Markup applies to the subtotal. Tax applies to subtotal plus markup.
            </p>
          </div>
          {writerEnabled ? null : (
            <p className="banner banner-warn">
              quoteWriterEnabled is off. Totals will still be saved. The customer letter will be skipped until an administrator turns the writer on.
            </p>
          )}
          {project.lines.length === 0 ? (
            <p className="banner banner-warn">
              Add line items before generating a quote. <Link href={`${base}/lines`}>Open line items</Link>
            </p>
          ) : (
            <ActionForm action={buildQuoteAction} className="card form-grid no-print">
              <input type="hidden" name="projectId" value={project.id} />
              <input type="hidden" name="returnTo" value={returnTo} />
              <label className="field">
                <span>Markup percent</span>
                <input name="markup" defaultValue={bpsInput(project.quotes[0]?.markupBps ?? project.user.defaultMarkupBps)} required />
              </label>
              <label className="field">
                <span>Tax percent</span>
                <input name="tax" defaultValue={bpsInput(project.quotes[0]?.taxRateBps ?? project.user.defaultTaxBps)} required />
              </label>
              <div>
                <SubmitButton className="btn btn-accent">Build quote</SubmitButton>
              </div>
            </ActionForm>
          )}
          {project.quotes.map((quote, index) => (
            <article key={quote.id} className="paper stack">
              <div className="cluster" style={{ justifyContent: "space-between" }}>
                <h3>Quote {String(quote.number).padStart(4, "0")}</h3>
                <StatusPill status={quote.status} />
              </div>
              <div className="totals">
                <div><span>Labor</span><span>{money(quote.laborCents)}</span></div>
                <div><span>Materials</span><span>{money(quote.materialCents)}</span></div>
                <div><span>Subtotal</span><span>{money(quote.subtotalCents)}</span></div>
                <div><span>Markup {bpsLabel(quote.markupBps)}</span><span>{money(quote.markupCents)}</span></div>
                <div><span>Tax {bpsLabel(quote.taxRateBps)}</span><span>{money(quote.taxCents)}</span></div>
                <div className="grand"><span>Total</span><span>{money(quote.totalCents)}</span></div>
              </div>
              <pre className="quote-body">{quote.body}</pre>
              <div className="cluster no-print">
                {index === 0 ? <PrintButton /> : null}
                {STATUSES.filter((status) => status !== quote.status).map((status) => (
                  <form key={status} action={setQuoteStatusAction}>
                    <input type="hidden" name="projectId" value={project.id} />
                    <input type="hidden" name="quoteId" value={quote.id} />
                    <input type="hidden" name="status" value={status} />
                    <input type="hidden" name="returnTo" value={returnTo} />
                    <button className="btn btn-small" type="submit">Mark {status}</button>
                  </form>
                ))}
              </div>
            </article>
          ))}
        </section>
      ) : null}
    </div>
  );
}
