import { getCurrentUser, homeFor } from "@/lib/auth";
import { SiteFooter, SiteHeader } from "@/components/site-frame";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  return (
    <>
      <SiteHeader homeHref={user ? homeFor(user.role.name) : null} />
      <main id="main">{children}</main>
      <SiteFooter />
    </>
  );
}
