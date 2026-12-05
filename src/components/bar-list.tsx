export function BarList({
  title,
  rows,
}: {
  title: string;
  rows: { label: string; value: number; display: string }[];
}) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <section className="card stack">
      <h2>{title}</h2>
      <div className="chart">
        {rows.map((row) => (
          <div className="chart-row" key={row.label}>
            <span>{row.label}</span>
            <div className="chart-track" role="img" aria-label={`${row.label} ${row.display}`}>
              <div className="chart-bar" style={{ width: row.value === 0 ? "0%" : `${Math.max(6, (row.value / max) * 100)}%` }} />
            </div>
            <strong>{row.display}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}
