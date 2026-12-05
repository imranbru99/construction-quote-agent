import Link from "next/link";
import { Logo } from "@/components/logo";
import { NavLinks } from "@/components/nav-links";
import { ThemeToggle } from "@/components/theme-toggle";

const links = [
  { href: "/about", label: "About" },
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/blog", label: "Blog" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader({ homeHref }: { homeHref: string | null }) {
  return (
    <header className="site-header">
      <div className="wrap header-bar">
        <Link href="/" aria-label="Northspan Quote home">
          <Logo />
        </Link>
        <NavLinks items={links} className="nav" label="Primary" />
        <div className="cluster">
          <ThemeToggle />
          {homeHref ? (
            <Link className="btn btn-primary btn-small" href={homeHref}>
              Open workspace
            </Link>
          ) : (
            <>
              <Link className="btn btn-ghost btn-small" href="/login">
                Sign in
              </Link>
              <Link className="btn btn-primary btn-small" href="/register">
                Create account
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div className="stack">
          <Logo />
          <p className="muted">Quotes calculated in cents from the walkthrough. No payment collection.</p>
        </div>
        <div>
          <strong>Product</strong>
          <Link href="/features">Features</Link>
          <Link href="/pricing">Pricing</Link>
          <Link href="/blog">Field notes</Link>
        </div>
        <div>
          <strong>Company</strong>
          <Link href="/about">About</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </div>
      </div>
    </footer>
  );
}
