import type { Metadata } from "next";
import { WorkspaceShell } from "@/components/workspace-shell";
import { requireContractor } from "@/lib/auth";

export const metadata: Metadata = { title: "Workspace", robots: { index: false, follow: false } };

const items = [
  { href: "/app", label: "Dashboard" },
  { href: "/app/clients", label: "Clients" },
  { href: "/app/projects", label: "Projects" },
  { href: "/app/profile", label: "Profile" },
  { href: "/app/settings", label: "Settings" },
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireContractor();
  return (
    <WorkspaceShell title={`${user.companyName || "Northspan Quote"} desk`} items={items}>
      <main id="main">{children}</main>
    </WorkspaceShell>
  );
}
