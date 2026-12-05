import { isLineKind } from "@/lib/constants";
import { audit } from "@/lib/audit";
import { money } from "@/lib/format";
import { notify } from "@/lib/notify";
import { prisma } from "@/lib/prisma";
import { priceQuote, type QuoteLineInput } from "@/lib/quote-math";
import { roomsFromPriced, writeQuoteBody, writeTotalsOnly } from "@/lib/quote-template";
import { getFlag, getSetting } from "@/lib/settings";

export type QuoteBuildPayload = {
  projectId: string;
  taxRateBps: number;
  markupBps: number;
  actorId: string | null;
};

export function parseQuotePayload(raw: string): QuoteBuildPayload {
  let data: Partial<QuoteBuildPayload>;
  try {
    data = JSON.parse(raw) as Partial<QuoteBuildPayload>;
  } catch {
    throw new Error("Job payload is not valid JSON.");
  }
  const taxRateBps = data.taxRateBps;
  const markupBps = data.markupBps;
  if (!data.projectId || typeof data.projectId !== "string") throw new Error("Job payload is missing projectId.");
  if (typeof taxRateBps !== "number" || typeof markupBps !== "number" || !Number.isInteger(taxRateBps) || !Number.isInteger(markupBps)) {
    throw new Error("Job payload rates must be whole numbers of basis points.");
  }
  if (taxRateBps < 0 || taxRateBps > 10000 || markupBps < 0 || markupBps > 10000) {
    throw new Error("Job payload rates must stay between 0 and 100 percent.");
  }
  return {
    projectId: data.projectId,
    taxRateBps,
    markupBps,
    actorId: typeof data.actorId === "string" ? data.actorId : null,
  };
}

export async function runQuoteBuild(jobId: string, payload: QuoteBuildPayload) {
  const project = await prisma.project.findUnique({
    where: { id: payload.projectId },
    include: {
      client: true,
      user: true,
      rooms: { orderBy: { sortOrder: "asc" } },
      lines: { include: { room: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
    },
  });
  if (!project) throw new Error("Project not found.");
  if (project.lines.length === 0) throw new Error("Add at least one line item before building a quote.");

  const inputs: QuoteLineInput[] = project.lines.map((line) => {
    if (!isLineKind(line.kind)) throw new Error(`Line "${line.description}" has an unknown kind.`);
    return {
      kind: line.kind,
      description: line.description,
      qty: line.qty,
      unit: line.unit,
      unitCents: line.unitCents,
      roomName: line.room.name,
    };
  });
  const totals = priceQuote(inputs, payload.markupBps, payload.taxRateBps);
  const writerEnabled = await getFlag("quoteWriterEnabled", true);
  const validityRaw = Number(await getSetting("quoteValidityDays", "30"));
  const validityDays = Number.isInteger(validityRaw) && validityRaw >= 1 && validityRaw <= 365 ? validityRaw : 30;
  const preparedOn = new Date();

  let created = false;
  const quote = await prisma.$transaction(async (tx) => {
    const again = await tx.quote.findUnique({ where: { jobId } });
    if (again) return again;
    const owner = await tx.user.update({
      where: { id: project.userId },
      data: { quoteSeq: { increment: 1 } },
    });
    const body = writerEnabled
      ? writeQuoteBody({
          quoteNumber: owner.quoteSeq,
          preparedOn,
          validityDays,
          contractorName: project.user.name,
          companyName: project.user.companyName,
          licenseNo: project.user.licenseNo,
          clientName: project.client.name,
          projectName: project.name,
          siteAddress: project.siteAddress,
          rooms: roomsFromPriced(
            totals.lines,
            project.rooms.map((room) => room.name),
          ),
          totals,
        })
      : writeTotalsOnly(owner.quoteSeq, totals);
    created = true;
    return tx.quote.create({
      data: {
        projectId: project.id,
        jobId,
        number: owner.quoteSeq,
        taxRateBps: totals.taxRateBps,
        markupBps: totals.markupBps,
        subtotalCents: totals.subtotalCents,
        markupCents: totals.markupCents,
        laborCents: totals.laborCents,
        materialCents: totals.materialCents,
        taxCents: totals.taxCents,
        totalCents: totals.totalCents,
        body,
        status: "draft",
        writerEnabled,
        createdById: payload.actorId,
      },
    });
  });

  if (created) {
    await notify(
      project.userId,
      `Quote ${String(quote.number).padStart(4, "0")} is ready`,
      `${project.name} totals ${money(quote.totalCents)}, including markup and tax.`,
      `/app/projects/${project.id}/quote`,
    );
    await audit({
      actorId: payload.actorId,
      action: "quote.build",
      entity: "Quote",
      entityId: quote.id,
      meta: {
        projectId: project.id,
        number: quote.number,
        subtotalCents: quote.subtotalCents,
        markupCents: quote.markupCents,
        taxCents: quote.taxCents,
        totalCents: quote.totalCents,
        writerEnabled,
      },
    });
  }

  return { id: quote.id, number: quote.number, created };
}
