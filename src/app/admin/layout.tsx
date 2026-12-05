import type { Metadata } from "next";
import { WorkspaceShell } from "@/components/workspace-shell";
import { requireDesk } from "@/lib/auth";

export const metadata: Metadata = { title: "Desk", robots: { index: false, follow: false } };

const items = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/roles", label: "Roles" },
  { href: "/admin/clients", label: "Clients" },
  { href: "/admin/projects", label: "Projects" },
  { href: "/admin/quotes", label: "Quotes" },
  { href: "/admin/jobs", label: "Jobs" },
  { href: "/admin/audit", label: "Audit" },
  { href: "/admin/notifications", label: "Notifications" },
  { href: "/admin/settings", label: "Settings" },
  { href: "/admin/blog", label: "Blog" },
  { href: "/admin/contacts", label: "Messages" },
  { href: "/admin/testimonials", label: "Testimonials" },
  { href: "/admin/pricing", label: "Pricing" },
  { href: "/admin/media", label: "Media" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireDesk();
  return (
    <WorkspaceShell title="Northspan Quote desk" items={items}>
      <main id="main">{children}</main>
    </WorkspaceShell>
  );
}
