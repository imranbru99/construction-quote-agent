import type { Metadata } from "next";
import Link from "next/link";
import { SampleMath } from "@/components/sample-math";
import { money } from "@/lib/format";
import { parseFeatures } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Price the walk before you leave the driveway",
  description: "Northspan Quote turns rooms, labor hours, and material allowances into a customer quote calculated in integer cents.",
};

export default async function HomePage() {
  const [testimonials, plans] = await Promise.all([
    prisma.testimonial.findMany({ where: { published: true }, orderBy: { sortOrder: "asc" }, take: 3 }),
    prisma.pricingPlan.findMany({ orderBy: { sortOrder: "asc" }, take: 3 }),
  ]);
  return (
    <>
      <section className="wrap section hero">
        <div>
          <p className="kicker">Field quote</p>
          <h1>Price the walk before you leave the driveway.</h1>
          <p className="lede" style={{ marginTop: "1rem" }}>
            Rooms, labor hours, and material allowances stay in integer cents. The customer letter is written from those figures, not from a second spreadsheet.
          </p>
          <div className="hero-actions">
            <Link className="btn btn-accent" href="/register">Start a workspace</Link>
            <Link className="btn" href="/features">See the calculator</Link>
          </div>
        </div>
        <SampleMath />
      </section>
      <section className="wrap section">
        <p className="kicker">How a quote gets made</p>
        <div className="card-grid">
          <article className="card stack">
            <h2>Walk the rooms</h2>
            <p>Name the kitchen, the stair, the bath. Each line is labor or material, with a quantity, a unit, and a unit price in cents.</p>
          </article>
          <article className="card stack">
            <h2>Let the job do the math</h2>
            <p>Generate quote enqueues a QUOTE_BUILD job. Subtotal, markup, tax, and total are rounded to the nearest cent and saved.</p>
          </article>
          <article className="card stack">
            <h2>Send the letter</h2>
            <p>When quoteWriterEnabled is on, a template writes the customer text from the saved rooms and totals. Northspan Quote does not collect payment.</p>
          </article>
        </div>
      </section>
      <section className="wrap section">
        <p className="kicker">From shops already pricing this way</p>
        <div className="card-grid">
          {testimonials.map((item) => (
            <blockquote key={item.id} className="card stack">
              <p>“{item.quote}”</p>
              <footer className="fine">{item.name}, {item.role} at {item.company}</footer>
            </blockquote>
          ))}
        </div>
      </section>
      <section className="wrap section">
        <div className="cluster" style={{ justifyContent: "space-between" }}>
          <h2>Plans for a one-truck shop or a full estimating desk.</h2>
          <Link className="btn" href="/pricing">Compare plans</Link>
        </div>
        <div className="card-grid" style={{ marginTop: "1rem" }}>
          {plans.map((plan) => (
            <article key={plan.id} className="card stack">
              <h3>{plan.name}</h3>
              <p className="serif" style={{ fontSize: "2rem" }}>{money(plan.priceCents)}<span className="fine"> / {plan.interval}</span></p>
              <p>{plan.description}</p>
              <ul>
                {parseFeatures(plan.features).slice(0, 4).map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
