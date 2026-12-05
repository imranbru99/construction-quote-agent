import { ActionForm } from "@/components/action-form";
import { Flash } from "@/components/flash";
import { ConfirmButton, SubmitButton } from "@/components/submit-button";
import { requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteTestimonialAction, saveTestimonialAction } from "@/server/content-actions";

export default async function TestimonialsPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  await requirePermission("content.manage");
  const query = await searchParams;
  const rows = await prisma.testimonial.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div className="stack">
      <Flash notice={query.notice} error={query.error} />
      <div>
        <p className="kicker">Testimonials</p>
        <h1>What shops say on the home page.</h1>
      </div>
      {rows.map((row) => (
        <article key={row.id} className="card stack">
          <ActionForm action={saveTestimonialAction} className="stack">
            <input type="hidden" name="id" value={row.id} />
            <label className="field"><span>Name</span><input name="name" defaultValue={row.name} required /></label>
            <label className="field"><span>Role</span><input name="role" defaultValue={row.role} required /></label>
            <label className="field"><span>Company</span><input name="company" defaultValue={row.company} required /></label>
            <label className="field"><span>Quote</span><textarea name="quote" defaultValue={row.quote} required /></label>
            <label className="field"><span>Sort</span><input name="sortOrder" defaultValue={row.sortOrder} /></label>
            <label className="cluster"><input type="checkbox" name="published" defaultChecked={row.published} /> Published</label>
            <SubmitButton>Save testimonial</SubmitButton>
          </ActionForm>
          <form action={deleteTestimonialAction}>
            <input type="hidden" name="id" value={row.id} />
            <ConfirmButton message="Delete this testimonial?">Delete</ConfirmButton>
          </form>
        </article>
      ))}
      <ActionForm action={saveTestimonialAction} className="card stack">
        <h2>New testimonial</h2>
        <label className="field"><span>Name</span><input name="name" required /></label>
        <label className="field"><span>Role</span><input name="role" required /></label>
        <label className="field"><span>Company</span><input name="company" required /></label>
        <label className="field"><span>Quote</span><textarea name="quote" required /></label>
        <label className="field"><span>Sort</span><input name="sortOrder" defaultValue="0" /></label>
        <label className="cluster"><input type="checkbox" name="published" defaultChecked /> Published</label>
        <SubmitButton>Add testimonial</SubmitButton>
      </ActionForm>
    </div>
  );
}
