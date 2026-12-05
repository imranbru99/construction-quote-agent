import { ActionForm } from "@/components/action-form";
import { Flash } from "@/components/flash";
import { SubmitButton } from "@/components/submit-button";
import { requirePermission } from "@/lib/auth";
import { bpsInput } from "@/lib/format";
import { shopSettings } from "@/lib/settings";
import { saveWorkspaceSettingsAction } from "@/server/admin-actions";

export default async function AdminSettingsPage({ searchParams }: { searchParams: Promise<{ notice?: string; error?: string }> }) {
  await requirePermission("settings.manage");
  const query = await searchParams;
  const settings = await shopSettings();
  return (
    <div className="stack">
      <Flash notice={query.notice} error={query.error} />
      <div>
        <p className="kicker">Settings</p>
        <h1>Workspace</h1>
      </div>
      <ActionForm action={saveWorkspaceSettingsAction} className="card stack">
        <label className="cluster">
          <input type="checkbox" name="quoteWriterEnabled" defaultChecked={settings.quoteWriterEnabled} />
          quoteWriterEnabled — write the customer letter when a quote is built
        </label>
        <label className="field"><span>Product name</span><input name="productName" defaultValue={settings.productName} required /></label>
        <label className="field"><span>Support email</span><input name="supportEmail" type="email" defaultValue={settings.supportEmail} required /></label>
        <label className="field"><span>Default tax percent for new accounts</span><input name="defaultTax" defaultValue={bpsInput(settings.defaultTaxBps)} required /></label>
        <label className="field"><span>Default markup percent for new accounts</span><input name="defaultMarkup" defaultValue={bpsInput(settings.defaultMarkupBps)} required /></label>
        <label className="field"><span>Quote validity in days</span><input name="quoteValidityDays" defaultValue={settings.quoteValidityDays} required /></label>
        <p className="fine">Quote dates use America/Chicago. Turning the writer off does not stop the cent calculator.</p>
        <SubmitButton>Save settings</SubmitButton>
      </ActionForm>
    </div>
  );
}
