import { ActionForm } from "@/components/action-form";
import { Flash } from "@/components/flash";
import { ConfirmButton, SubmitButton } from "@/components/submit-button";
import { requirePermission } from "@/lib/auth";
import { centsToInput } from "@/lib/parse";
import { parseFeatures } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { deletePlanAction, savePlanAction } from "@/server/content-actions";

export default async function PricingAdminPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  await requirePermission("content.manage");
  const query = await searchParams;
  const plans = await prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <div className="stack">
      <Flash notice={query.notice} error={query.error} />
      <div>
        <p className="kicker">Pricing</p>
        <h1>Published plans. No checkout.</h1>
      </div>
      {plans.map((plan) => (
        <article key={plan.id} className="card stack">
          <ActionForm action={savePlanAction} className="stack">
            <input type="hidden" name="id" value={plan.id} />
            <label className="field"><span>Name</span><input name="name" defaultValue={plan.name} required /></label>
            <label className="field"><span>Price in dollars</span><input name="price" defaultValue={centsToInput(plan.priceCents)} required /></label>
            <label className="field"><span>Description</span><textarea name="description" defaultValue={plan.description} required /></label>
            <label className="field"><span>Features, one per line</span><textarea name="features" defaultValue={parseFeatures(plan.features).join("\n")} required /></label>
            <label className="field"><span>Sort</span><input name="sortOrder" defaultValue={plan.sortOrder} /></label>
            <label className="cluster"><input type="checkbox" name="highlighted" defaultChecked={plan.highlighted} /> Highlight</label>
            <SubmitButton>Save plan</SubmitButton>
          </ActionForm>
          <form action={deletePlanAction}>
            <input type="hidden" name="id" value={plan.id} />
            <ConfirmButton message="Delete this plan?">Delete plan</ConfirmButton>
          </form>
        </article>
      ))}
      <ActionForm action={savePlanAction} className="card stack">
        <h2>New plan</h2>
        <label className="field"><span>Name</span><input name="name" required /></label>
        <label className="field"><span>Price in dollars</span><input name="price" defaultValue="0.00" required /></label>
        <label className="field"><span>Description</span><textarea name="description" required /></label>
        <label className="field"><span>Features, one per line</span><textarea name="features" required /></label>
        <label className="field"><span>Sort</span><input name="sortOrder" defaultValue="0" /></label>
        <label className="cluster"><input type="checkbox" name="highlighted" /> Highlight</label>
        <SubmitButton>Add plan</SubmitButton>
      </ActionForm>
    </div>
  );
}
