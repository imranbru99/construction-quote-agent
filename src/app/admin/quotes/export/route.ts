import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { csvRow } from "@/lib/csv";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role.name === "USER" || !hasPermission(user, "quotes.export")) {
    return new NextResponse("Forbidden", { status: 403 });
  }
  const quotes = await prisma.quote.findMany({
    orderBy: { createdAt: "desc" },
    include: { project: { include: { client: true, user: true } } },
  });
  const lines = [
    csvRow([
      "number",
      "status",
      "project",
      "siteAddress",
      "client",
      "contractor",
      "taxRateBps",
      "markupBps",
      "subtotalCents",
      "markupCents",
      "laborCents",
      "materialCents",
      "taxCents",
      "totalCents",
      "createdAt",
    ]),
    ...quotes.map((quote) =>
      csvRow([
        quote.number,
        quote.status,
        quote.project.name,
        quote.project.siteAddress,
        quote.project.client.name,
        quote.project.user.name,
        quote.taxRateBps,
        quote.markupBps,
        quote.subtotalCents,
        quote.markupCents,
        quote.laborCents,
        quote.materialCents,
        quote.taxCents,
        quote.totalCents,
        quote.createdAt.toISOString(),
      ]),
    ),
  ];
  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": "attachment; filename=\"northspan-quotes.csv\"",
    },
  });
}
