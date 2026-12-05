import { ActionForm } from "@/components/action-form";
import { Flash } from "@/components/flash";
import { SubmitButton } from "@/components/submit-button";
import { requireContractor } from "@/lib/auth";
import { bpsInput } from "@/lib/format";
import { shopSettings } from "@/lib/settings";
import { updateEstimatorSettingsAction } from "@/server/account-actions";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  const user = await requireContractor();
  const query = await searchParams;
  const shop = await shopSettings();
  return (
    <div className="stack">
      <Flash notice={query.notice} error={query.error} />
      <div>
        <p className="kicker">Settings</p>
        <h1>Defaults for the next quote.</h1>
        <p className="muted">These percents fill the generate form. You can still change them on a single quote. The quote writer is {shop.quoteWriterEnabled ? "on" : "off"} for the whole workspace.</p>
      </div>
      <ActionForm action={updateEstimatorSettingsAction} className="card stack">
        <label className="field"><span>Default markup percent</span><input name="markup" defaultValue={bpsInput(user.defaultMarkupBps)} required /></label>
        <label className="field"><span>Default tax percent</span><input name="tax" defaultValue={bpsInput(user.defaultTaxBps)} required /></label>
        <p className="fine">Quote letters stay valid for {shop.quoteValidityDays} days. Dates use America/Chicago. An administrator changes those workspace settings.</p>
        <SubmitButton>Save defaults</SubmitButton>
      </ActionForm>
    </div>
  );
}
