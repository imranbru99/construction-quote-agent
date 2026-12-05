import type { Metadata } from "next";
import Link from "next/link";
import { money, parseFeatures } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Northspan Quote plans for solo contractors and estimating desks. This product does not collect payment.",
};

export default async function PricingPage() {
  const plans = await prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" } });
  return (
    <article className="wrap section stack">
      <div className="prose">
        <p className="kicker">Pricing</p>
        <h1>Pay for seats, not for a payment form.</h1>
        <p>
          These prices are published so a shop can plan. Northspan Quote does not collect payment, store a card, or start a subscription from this site. Create an account and the quoting tools are available in the workspace.
        </p>
      </div>
      <div className="card-grid">
        {plans.map((plan) => (
          <article key={plan.id} className="card stack" style={plan.highlighted ? { borderColor: "var(--accent)" } : undefined}>
            <h2>{plan.name}</h2>
            <p className="serif" style={{ fontSize: "2.4rem" }}>{money(plan.priceCents)} <span className="fine">/ {plan.interval}</span></p>
            <p>{plan.description}</p>
            <ul>
              {parseFeatures(plan.features).map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
            <Link className="btn btn-primary" href="/register">Create an account</Link>
          </article>
        ))}
      </div>
    </article>
  );
}
