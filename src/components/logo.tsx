export function Logo({ title = "Northspan Quote" }: { title?: string }) {
  return (
    <span className="brand">
      <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="currentColor" />
        <path d="M8 23 V9 H23" fill="none" stroke="var(--bg)" strokeWidth="2.4" />
        <path d="M8 23 H20" fill="none" stroke="var(--accent)" strokeWidth="2.4" />
      </svg>
      <span>{title}</span>
    </span>
  );
}
