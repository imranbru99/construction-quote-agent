import { statSync } from "node:fs";
import { loadEnv } from "../src/lib/load-env";
import { JOB_QUOTE_BUILD } from "../src/lib/constants";
import { PERMISSIONS, STAFF_DENIED } from "../src/lib/permissions";
import { assertQuoteMath } from "../src/lib/quote-math";

loadEnv();
assertQuoteMath();

async function main() {
  const { prisma } = await import("../src/lib/prisma");
  const { hash } = await import("bcryptjs");
  const { runQuoteBuild } = await import("../src/lib/quote-build");

  await prisma.quote.deleteMany();
  await prisma.quoteLine.deleteMany();
  await prisma.room.deleteMany();
  await prisma.project.deleteMany();
  await prisma.client.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.mediaAsset.deleteMany();
  await prisma.job.deleteMany();
  await prisma.contactMessage.deleteMany();
  await prisma.blogPost.deleteMany();
  await prisma.testimonial.deleteMany();
  await prisma.pricingPlan.deleteMany();
  await prisma.setting.deleteMany();
  await prisma.user.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.role.deleteMany();
  await prisma.permission.deleteMany();

  const permissions = await Promise.all(
    PERMISSIONS.map(([key, description]) => prisma.permission.create({ data: { key, description } })),
  );
  const adminRole = await prisma.role.create({
    data: {
      name: "ADMIN",
      description: "Full desk control, including roles and account deletion.",
      system: true,
      permissions: { create: permissions.map((permission) => ({ permissionId: permission.id })) },
    },
  });
  const staffRole = await prisma.role.create({
    data: {
      name: "STAFF",
      description: "Estimators can run quotes and the desk, but cannot edit roles or delete users.",
      system: true,
      permissions: {
        create: permissions
          .filter((permission) => !STAFF_DENIED.has(permission.key as (typeof PERMISSIONS)[number][0]))
          .map((permission) => ({ permissionId: permission.id })),
      },
    },
  });
  const userRole = await prisma.role.create({
    data: {
      name: "USER",
      description: "Contractors manage their own clients, rooms, line items, and quotes.",
      system: true,
    },
  });

  const [adminHash, staffHash, userHash] = await Promise.all([
    hash("Admin12345!", 10),
    hash("Staff12345!", 10),
    hash("User12345!", 10),
  ]);

  const admin = await prisma.user.create({
    data: {
      email: "admin@quotes.test",
      passwordHash: adminHash,
      name: "Helena Voss",
      phone: "(312) 555-0142",
      companyName: "Northspan Quote",
      roleId: adminRole.id,
      defaultTaxBps: 825,
      defaultMarkupBps: 2000,
    },
  });
  const staff = await prisma.user.create({
    data: {
      email: "staff@quotes.test",
      passwordHash: staffHash,
      name: "Chris Adler",
      phone: "(312) 555-0177",
      companyName: "Northspan Quote",
      roleId: staffRole.id,
      defaultTaxBps: 825,
      defaultMarkupBps: 1800,
    },
  });
  const maya = await prisma.user.create({
    data: {
      email: "user@quotes.test",
      passwordHash: userHash,
      name: "Maya Chen",
      phone: "(708) 555-0194",
      companyName: "Hale Remodel Co.",
      licenseNo: "IL-RC-104482",
      roleId: userRole.id,
      defaultTaxBps: 825,
      defaultMarkupBps: 2000,
      quoteSeq: 1000,
    },
  });

  const settings: [string, string][] = [
    ["quoteWriterEnabled", "true"],
    ["productName", "Northspan Quote"],
    ["supportEmail", "hello@northspan.test"],
    ["defaultTaxBps", "825"],
    ["defaultMarkupBps", "2000"],
    ["quoteValidityDays", "30"],
  ];
  for (const [key, value] of settings) {
    await prisma.setting.create({ data: { key, value } });
  }

  const priya = await prisma.client.create({
    data: {
      userId: maya.id,
      name: "Priya Shah",
      email: "priya.shah@example.com",
      phone: "(708) 555-0118",
      billingAddress: "418 Cedar Lane, Oak Park, IL 60302",
      notes: "1924 bungalow. Occupied during the kitchen work. Protect the oak floors in the dining room.",
    },
  });
  const owen = await prisma.client.create({
    data: {
      userId: maya.id,
      name: "Owen Blake",
      email: "owen.blake@example.com",
      phone: "(847) 555-0160",
      billingAddress: "88 Harbor Street, Evanston, IL 60201",
      notes: "Rear yard access from the alley. Existing ledger board stays if the flashing is sound.",
    },
  });
  const lena = await prisma.client.create({
    data: {
      userId: maya.id,
      name: "Lena Ortiz",
      email: "lena.ortiz@example.com",
      phone: "(773) 555-0133",
      billingAddress: "1502 West Division Street, Chicago, IL 60622",
      notes: "Basement finish with a three-piece bath. Sump pump is already in the corner.",
    },
  });

  const kitchen = await prisma.project.create({
    data: {
      userId: maya.id,
      clientId: priya.id,
      name: "Shah kitchen and pantry",
      siteAddress: "418 Cedar Lane, Oak Park, IL 60302",
      status: "draft",
      notes: "Walked March 12. Keep the plaster ceiling. Electrical is a separate licensed allowance.",
    },
  });
  const deck = await prisma.project.create({
    data: {
      userId: maya.id,
      clientId: owen.id,
      name: "Blake rear deck and stair",
      siteAddress: "88 Harbor Street, Evanston, IL 60201",
      status: "draft",
      notes: "Replace decking, rails, and the yard stair. Ledger and footings were checked on the walk.",
    },
  });
  const basement = await prisma.project.create({
    data: {
      userId: maya.id,
      clientId: lena.id,
      name: "Ortiz basement finish",
      siteAddress: "1502 West Division Street, Chicago, IL 60622",
      status: "draft",
      notes: "Frame, drywall, and a new basement bath. Floor stays painted concrete.",
    },
  });

  const kitchenMain = await prisma.room.create({ data: { projectId: kitchen.id, name: "Kitchen", sortOrder: 1 } });
  const pantry = await prisma.room.create({ data: { projectId: kitchen.id, name: "Pantry", sortOrder: 2 } });
  const deckRoom = await prisma.room.create({ data: { projectId: deck.id, name: "Deck", sortOrder: 1 } });
  const stairs = await prisma.room.create({ data: { projectId: deck.id, name: "Stairs", sortOrder: 2 } });
  const basementRoom = await prisma.room.create({ data: { projectId: basement.id, name: "Basement", sortOrder: 1 } });
  const bath = await prisma.room.create({ data: { projectId: basement.id, name: "Basement bath", sortOrder: 2 } });

  const lines: {
    projectId: string;
    roomId: string;
    kind: string;
    description: string;
    qty: number;
    unit: string;
    unitCents: number;
  }[] = [
    { projectId: kitchen.id, roomId: kitchenMain.id, kind: "labor", description: "Protect floors and demo existing base cabinets", qty: 10, unit: "hr", unitCents: 6800 },
    { projectId: kitchen.id, roomId: kitchenMain.id, kind: "labor", description: "Install new base and wall cabinets", qty: 16, unit: "hr", unitCents: 7800 },
    { projectId: kitchen.id, roomId: kitchenMain.id, kind: "material", description: "Shaker base cabinets", qty: 14, unit: "lf", unitCents: 28500 },
    { projectId: kitchen.id, roomId: kitchenMain.id, kind: "material", description: "Quartz countertop allowance", qty: 42, unit: "sq ft", unitCents: 7200 },
    { projectId: kitchen.id, roomId: kitchenMain.id, kind: "labor", description: "Licensed electrician relocates two circuits", qty: 6, unit: "hr", unitCents: 9500 },
    { projectId: kitchen.id, roomId: kitchenMain.id, kind: "material", description: "Under-cabinet LED kit", qty: 3, unit: "ea", unitCents: 8600 },
    { projectId: kitchen.id, roomId: pantry.id, kind: "labor", description: "Build pantry shelving", qty: 8, unit: "hr", unitCents: 6800 },
    { projectId: kitchen.id, roomId: pantry.id, kind: "material", description: "Maple plywood", qty: 6, unit: "sheet", unitCents: 6400 },
    { projectId: deck.id, roomId: deckRoom.id, kind: "labor", description: "Demo existing decking and rails", qty: 12, unit: "hr", unitCents: 7200 },
    { projectId: deck.id, roomId: deckRoom.id, kind: "material", description: "Pressure-treated joists", qty: 18, unit: "ea", unitCents: 1850 },
    { projectId: deck.id, roomId: deckRoom.id, kind: "material", description: "Composite decking", qty: 320, unit: "sq ft", unitCents: 950 },
    { projectId: deck.id, roomId: deckRoom.id, kind: "labor", description: "Install decking and picture-frame border", qty: 18, unit: "hr", unitCents: 7800 },
    { projectId: deck.id, roomId: deckRoom.id, kind: "material", description: "Aluminum rail", qty: 46, unit: "lf", unitCents: 6200 },
    { projectId: deck.id, roomId: stairs.id, kind: "labor", description: "Build stair stringers and treads", qty: 8, unit: "hr", unitCents: 7800 },
    { projectId: basement.id, roomId: basementRoom.id, kind: "labor", description: "Frame basement walls", qty: 22, unit: "hr", unitCents: 6800 },
    { projectId: basement.id, roomId: basementRoom.id, kind: "material", description: "Metal studs and track", qty: 40, unit: "ea", unitCents: 980 },
    { projectId: basement.id, roomId: basementRoom.id, kind: "labor", description: "Hang and finish drywall", qty: 24, unit: "hr", unitCents: 6500 },
    { projectId: basement.id, roomId: basementRoom.id, kind: "material", description: "Moisture-resistant drywall", qty: 48, unit: "sheet", unitCents: 1850 },
    { projectId: basement.id, roomId: bath.id, kind: "labor", description: "Bath rough-in plumbing", qty: 10, unit: "hr", unitCents: 9800 },
    { projectId: basement.id, roomId: bath.id, kind: "material", description: "Bath fixture allowance", qty: 1, unit: "ea", unitCents: 240000 },
  ];
  await prisma.quoteLine.createMany({
    data: lines.map((line, index) => ({ ...line, sortOrder: index + 1 })),
  });

  async function finishQuote(projectId: string, markupBps: number, status: "sent" | "accepted") {
    const job = await prisma.job.create({
      data: {
        type: JOB_QUOTE_BUILD,
        payload: JSON.stringify({ projectId, taxRateBps: 825, markupBps, actorId: maya.id }),
        status: "pending",
      },
    });
    const result = await runQuoteBuild(job.id, { projectId, taxRateBps: 825, markupBps, actorId: maya.id });
    await prisma.job.update({
      where: { id: job.id },
      data: {
        status: "completed",
        attempts: 1,
        startedAt: new Date(),
        finishedAt: new Date(),
        result: `Quote ${String(result.number).padStart(4, "0")} saved.`,
      },
    });
    await prisma.quote.update({ where: { id: result.id }, data: { status } });
    await prisma.project.update({ where: { id: projectId }, data: { status } });
  }

  await finishQuote(deck.id, 1800, "sent");
  await finishQuote(basement.id, 2000, "accepted");

  await prisma.job.create({
    data: {
      type: JOB_QUOTE_BUILD,
      payload: JSON.stringify({ projectId: kitchen.id, taxRateBps: 825, markupBps: 2000, actorId: maya.id }),
      status: "pending",
      runAt: new Date(),
    },
  });

  await prisma.notification.updateMany({ where: { userId: maya.id }, data: { read: true } });
  await prisma.notification.create({
    data: {
      userId: maya.id,
      title: "Shah kitchen is still a draft",
      body: "The pantry and kitchen lines are on the project. Build the quote when the countertop allowance is confirmed.",
      href: `/app/projects/${kitchen.id}/quote`,
    },
  });

  await prisma.blogPost.create({
    data: {
      slug: "pricing-a-kitchen-after-the-walkthrough",
      title: "Pricing a kitchen after the walkthrough",
      excerpt: "Write the rooms down before you leave the driveway, then let the cents decide the total.",
      authorName: "Helena Voss",
      published: true,
      publishedAt: new Date("2026-02-11T15:00:00.000Z"),
      content: `A kitchen quote falls apart when the cabinet run, the countertop, and the electrician live in three different notes. Northspan Quote keeps them on one project.

## Walk the rooms first

Name the kitchen and the pantry as separate rooms. Demo, installation, and the electrician are labor lines. Cabinets, stone, and light kits are material lines. Each line gets a quantity, a unit, and a unit price in cents.

## Let markup and tax wait

Do not bury markup inside a unit price you will forget next month. Record the cost, then apply the shop markup in basis points to the whole subtotal. Apply sales tax after that markup. The letter repeats those saved totals.

## Send what you measured

If a countertop is an allowance, say so on the line. The customer should be able to point at a room total and see which lines made it. That is the whole point of writing the quote from the walk instead of from memory.`,
    },
  });
  await prisma.blogPost.create({
    data: {
      slug: "labor-hours-and-material-allowances",
      title: "Labor hours and material allowances on a remodel quote",
      excerpt: "Hours and allowances can share a quote without sharing a unit price.",
      authorName: "Chris Adler",
      published: true,
      publishedAt: new Date("2026-03-04T15:00:00.000Z"),
      content: `Estimators mix two kinds of money on every remodel: time the crew will spend, and goods the shop will buy. They should stay in separate lines.

## Labor is hours

A deck demo at twelve hours and a stair build at eight hours are different lines even when the hourly rate matches. Rounding happens on each line, to the nearest cent, so a half hour does not disappear into a round dollar.

## Materials are counts

Joists, square feet of decking, and linear feet of rail each carry their own unit. An allowance, such as a bath fixture package, is still a material line with a quantity of one and a price you are willing to stand behind.

## The job writes the letter

When you generate a quote, Northspan Quote enqueues a QUOTE_BUILD job. The worker reads the lines, stores subtotal, markup, tax, and total in cents, and fills the customer letter from those figures when the quote writer is on.`,
    },
  });

  await prisma.testimonial.createMany({
    data: [
      {
        name: "Avery Holt",
        role: "Owner",
        company: "Holt Built",
        quote: "We stopped retyping the kitchen total into the email. The letter matches the line items we walked.",
        published: true,
        sortOrder: 1,
      },
      {
        name: "Nadia Rahman",
        role: "Estimator",
        company: "South Branch Carpentry",
        quote: "Markup and tax sit where the crew can see them. A deck quote no longer hides the rail allowance.",
        published: true,
        sortOrder: 2,
      },
      {
        name: "Eli Navarro",
        role: "Principal",
        company: "Navarro Kitchens",
        quote: "The cent totals give us a number we can defend when a client asks how the pantry was priced.",
        published: true,
        sortOrder: 3,
      },
    ],
  });

  await prisma.pricingPlan.createMany({
    data: [
      {
        name: "Field",
        priceCents: 0,
        interval: "month",
        description: "One contractor, unlimited draft quotes, and the cent calculator.",
        features: JSON.stringify([
          "Clients, rooms, and line items",
          "Integer-cent quote totals",
          "Customer letter from saved facts",
          "No payment collection",
        ]),
        highlighted: false,
        sortOrder: 1,
      },
      {
        name: "Crew",
        priceCents: 4900,
        interval: "month",
        description: "A small estimating desk with export and the job queue.",
        features: JSON.stringify([
          "Everything in Field",
          "Staff seats for estimators",
          "CSV export of quotes",
          "QUOTE_BUILD job history",
        ]),
        highlighted: true,
        sortOrder: 2,
      },
      {
        name: "Shop",
        priceCents: 12900,
        interval: "month",
        description: "Roles, audit history, and a writer switch for the whole shop.",
        features: JSON.stringify([
          "Everything in Crew",
          "Role and permission editing",
          "Audit log",
          "quoteWriterEnabled control",
        ]),
        highlighted: false,
        sortOrder: 3,
      },
    ],
  });

  await prisma.contactMessage.create({
    data: {
      name: "Jonah Peck",
      email: "jonah.peck@example.com",
      phone: "(312) 555-0188",
      company: "Peck Stair Co.",
      subject: "Staff seats for two estimators",
      body: "We price stairs and rails for other remodelers. I want two staff logins and a CSV of every quote we mark sent. We do not need a payment page.",
    },
  });

  const mark = statSync("public/brand/mark.svg");
  await prisma.mediaAsset.create({
    data: {
      filename: "mark.svg",
      mimeType: "image/svg+xml",
      url: "/brand/mark.svg",
      size: mark.size,
      alt: "Northspan Quote carpenter-square mark on ink black",
      uploadedById: admin.id,
    },
  });

  await prisma.auditLog.createMany({
    data: [
      { actorId: admin.id, action: "auth.login", entity: "User", entityId: admin.id },
      { actorId: staff.id, action: "auth.login", entity: "User", entityId: staff.id },
      { actorId: maya.id, action: "project.create", entity: "Project", entityId: kitchen.id, meta: JSON.stringify({ name: "Shah kitchen and pantry" }) },
    ],
  });

  const pending = await prisma.job.count({ where: { status: "pending", type: JOB_QUOTE_BUILD } });
  const quotes = await prisma.quote.count();
  console.log(`Seeded Northspan Quote. Quotes on file: ${quotes}. Pending QUOTE_BUILD jobs: ${pending}.`);
  await prisma.$disconnect();
}

main().catch(async (error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
