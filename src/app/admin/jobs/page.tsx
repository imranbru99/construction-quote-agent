import { Flash } from "@/components/flash";
import { ConfirmButton } from "@/components/submit-button";
import { requirePermission } from "@/lib/auth";
import { dateTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { retryJobAction, runJobsAction } from "@/server/admin-actions";

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string; error?: string; processed?: string; failed?: string; built?: string }>;
}) {
  await requirePermission("jobs.manage");
  const query = await searchParams;
  const jobs = await prisma.job.findMany({ orderBy: { createdAt: "desc" }, take: 50 });
  const extra = query.processed
    ? `Processed ${query.processed}, failed ${query.failed ?? "0"}, quotes built ${query.built ?? "0"}.`
    : undefined;
  return (
    <div className="stack">
      <Flash notice={query.notice} error={query.error} extra={extra} />
      <div className="cluster" style={{ justifyContent: "space-between" }}>
        <div>
          <p className="kicker">Jobs</p>
          <h1>QUOTE_BUILD queue</h1>
          <p className="muted">The same runner used by npm run jobs.</p>
        </div>
        <form action={runJobsAction}>
          <button className="btn btn-accent" type="submit">Run pending jobs</button>
        </form>
      </div>
      <div className="card table-wrap">
        <table>
          <thead><tr><th>Type</th><th>Status</th><th>Attempts</th><th>Result</th><th></th></tr></thead>
          <tbody>
            {jobs.map((job) => (
              <tr key={job.id}>
                <td>{job.type}<p className="fine">{dateTime(job.createdAt)}</p></td>
                <td>{job.status}</td>
                <td>{job.attempts}</td>
                <td className="fine">{job.result || job.lastError || "—"}</td>
                <td>
                  {job.status === "failed" || job.status === "completed" ? (
                    <form action={retryJobAction}>
                      <input type="hidden" name="id" value={job.id} />
                      <ConfirmButton message="Queue this job again and run the worker?" className="btn btn-small">Run again</ConfirmButton>
                    </form>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
