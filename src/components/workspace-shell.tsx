import Link from "next/link";
import { Logo } from "@/components/logo";
import { NavLinks } from "@/components/nav-links";
import { ThemeToggle } from "@/components/theme-toggle";

export function WorkspaceShell({
  title,
  items,
  children,
}: {
  title: string;
  items: { href: string; label: string }[];
  children: React.ReactNode;
}) {
  return (
    <>
      <header className="site-header">
        <div className="wrap-wide header-bar">
          <Link href={items[0]?.href ?? "/"} aria-label={`${title} home`}>
            <Logo title={title} />
          </Link>
          <div className="cluster">
            <ThemeToggle />
            <form action="/api/auth/logout" method="post">
              <button className="btn btn-ghost btn-small" type="submit">Sign out</button>
            </form>
          </div>
        </div>
      </header>
      <div className="app-shell wrap-wide">
        <aside className="side">
          <NavLinks items={items} className="side-nav" label={title} />
        </aside>
        <div className="app-main">{children}</div>
      </div>
    </>
  );
}
