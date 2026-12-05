import { Flash } from "@/components/flash";
import { ProjectTools } from "@/components/project-tools";
import { loadProjectDetail } from "@/lib/access";
import { shopSettings } from "@/lib/settings";

export default async function AdminLinesPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ notice?: string; error?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const [{ project }, settings] = await Promise.all([loadProjectDetail(id), shopSettings()]);
  return (
    <div className="stack">
      <Flash notice={query.notice} error={query.error} />
      <ProjectTools project={project} returnTo={`/admin/projects/${id}/lines`} writerEnabled={settings.quoteWriterEnabled} mode="lines" />
    </div>
  );
}
