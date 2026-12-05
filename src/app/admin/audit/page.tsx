import { Flash } from "@/components/flash";
import { requirePermission } from "@/lib/auth";
import { dateTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export default async function AuditPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  await requirePermission("audit.read");
  const query = await searchParams;
  const rows = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { actor: true },
  });
  return (
    <div className="stack">
      <Flash notice={query.notice} />
      <div>
        <p className="kicker">Audit</p>
        <h1>What changed.</h1>
      </div>
      <div className="card table-wrap">
        <table>
          <thead><tr><th>When</th><th>Actor</th><th>Action</th><th>Entity</th><th>Detail</th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{dateTime(row.createdAt)}</td>
                <td>{row.actor?.email ?? "system"}</td>
                <td>{row.action}</td>
                <td>{row.entity}</td>
                <td className="fine">{row.meta ?? row.entityId ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
