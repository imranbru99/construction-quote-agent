"use server";

import { redirect } from "next/navigation";
import { loadProjectDetail } from "@/lib/access";
import { audit } from "@/lib/audit";
import { requireContractor } from "@/lib/auth";
import { isLineKind, isStatus, JOB_QUOTE_BUILD } from "@/lib/constants";
import { dbError } from "@/lib/db-error";
import { field, firstIssue } from "@/lib/form";
import { safeNextPath } from "@/lib/format";
import { enqueueJob, processPendingJobs } from "@/lib/jobs";
import type { ActionState } from "@/lib/notices";
import { hasPermission } from "@/lib/permissions";
import { dollarsToCents, parsePercentToBps, parseQty, parseUnit } from "@/lib/parse";
import { prisma } from "@/lib/prisma";
import { clientSchema, lineSchema, projectSchema, roomSchema } from "@/lib/validators";

function projectReturn(role: string, projectId: string, formData: FormData, suffix = "") {
  const fallback = role === "USER" ? `/app/projects/${projectId}${suffix}` : `/admin/projects/${projectId}`;
  return safeNextPath(field(formData, "returnTo"), fallback);
}

export async function createClientAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireContractor();
  const parsed = clientSchema.safeParse({
    name: field(formData, "name"),
    email: field(formData, "email"),
    phone: field(formData, "phone"),
    billingAddress: field(formData, "billingAddress"),
    notes: field(formData, "notes"),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const client = await prisma.client.create({ data: { ...parsed.data, userId: user.id } });
  await audit({ actorId: user.id, action: "client.create", entity: "Client", entityId: client.id });
  redirect(`/app/clients/${client.id}?notice=client-saved`);
}

export async function updateClientAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireContractor();
  const id = field(formData, "id");
  const existing = await prisma.client.findFirst({ where: { id, userId: user.id } });
  if (!existing) redirect("/app/clients?error=missing");
  const parsed = clientSchema.safeParse({
    name: field(formData, "name"),
    email: field(formData, "email"),
    phone: field(formData, "phone"),
    billingAddress: field(formData, "billingAddress"),
    notes: field(formData, "notes"),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  await prisma.client.update({ where: { id }, data: parsed.data });
  await audit({ actorId: user.id, action: "client.update", entity: "Client", entityId: id });
  redirect(`/app/clients/${id}?notice=client-saved`);
}

export async function deleteClientAction(formData: FormData) {
  const user = await requireContractor();
  const id = field(formData, "id");
  const existing = await prisma.client.findFirst({ where: { id, userId: user.id }, include: { _count: { select: { projects: true } } } });
  if (!existing) redirect("/app/clients?error=missing");
  if (existing._count.projects > 0) redirect(`/app/clients/${id}?error=client-has-projects`);
  await prisma.client.delete({ where: { id } });
  await audit({ actorId: user.id, action: "client.delete", entity: "Client", entityId: id });
  redirect("/app/clients?notice=client-deleted");
}

export async function createProjectAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireContractor();
  const client = await prisma.client.findFirst({ where: { id: field(formData, "clientId"), userId: user.id } });
  if (!client) return { error: "Choose one of your clients." };
  const parsed = projectSchema.safeParse({
    name: field(formData, "name"),
    siteAddress: field(formData, "siteAddress"),
    notes: field(formData, "notes"),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const project = await prisma.project.create({
    data: {
      ...parsed.data,
      userId: user.id,
      clientId: client.id,
      status: "draft",
      rooms: { create: { name: "General conditions", sortOrder: 1 } },
    },
  });
  await audit({ actorId: user.id, action: "project.create", entity: "Project", entityId: project.id });
  redirect(`/app/projects/${project.id}?notice=project-saved`);
}

export async function updateProjectAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { user, project } = await loadProjectDetail(field(formData, "projectId"));
  const parsed = projectSchema.safeParse({
    name: field(formData, "name"),
    siteAddress: field(formData, "siteAddress"),
    notes: field(formData, "notes"),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const status = field(formData, "status");
  if (!isStatus(status)) return { error: "Choose a project status." };
  await prisma.project.update({ where: { id: project.id }, data: { ...parsed.data, status } });
  const latest = await prisma.quote.findFirst({ where: { projectId: project.id }, orderBy: { createdAt: "desc" } });
  if (latest && latest.status !== status) {
    await prisma.quote.update({ where: { id: latest.id }, data: { status } });
  }
  await audit({ actorId: user.id, action: "project.update", entity: "Project", entityId: project.id, meta: { status } });
  redirect(`${projectReturn(user.role.name, project.id, formData)}?notice=project-updated`);
}

export async function deleteProjectAction(formData: FormData) {
  const { user, project } = await loadProjectDetail(field(formData, "projectId"));
  await prisma.project.delete({ where: { id: project.id } });
  await audit({ actorId: user.id, action: "project.delete", entity: "Project", entityId: project.id });
  redirect(user.role.name === "USER" ? "/app/projects?notice=project-deleted" : "/admin/projects?notice=project-deleted");
}

export async function saveRoomAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { user, project } = await loadProjectDetail(field(formData, "projectId"));
  const parsed = roomSchema.safeParse({ name: field(formData, "name") });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const roomId = field(formData, "roomId");
  if (roomId) {
    const room = await prisma.room.findFirst({ where: { id: roomId, projectId: project.id } });
    if (!room) return { error: "That room is no longer on this project." };
    await prisma.room.update({ where: { id: room.id }, data: { name: parsed.data.name } });
  } else {
    const last = await prisma.room.aggregate({ where: { projectId: project.id }, _max: { sortOrder: true } });
    await prisma.room.create({
      data: { projectId: project.id, name: parsed.data.name, sortOrder: (last._max.sortOrder ?? 0) + 1 },
    });
  }
  await audit({ actorId: user.id, action: "room.save", entity: "Project", entityId: project.id });
  redirect(`${projectReturn(user.role.name, project.id, formData)}?notice=room-saved`);
}

export async function deleteRoomAction(formData: FormData) {
  const { user, project } = await loadProjectDetail(field(formData, "projectId"));
  const room = await prisma.room.findFirst({ where: { id: field(formData, "roomId"), projectId: project.id } });
  if (!room) redirect(`${projectReturn(user.role.name, project.id, formData)}?error=missing`);
  await prisma.room.delete({ where: { id: room.id } });
  await audit({ actorId: user.id, action: "room.delete", entity: "Room", entityId: room.id });
  redirect(`${projectReturn(user.role.name, project.id, formData)}?notice=room-deleted`);
}

export async function saveLineAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { user, project } = await loadProjectDetail(field(formData, "projectId"));
  const kind = field(formData, "kind");
  if (!isLineKind(kind)) return { error: "Choose labor or material." };
  const parsed = lineSchema.safeParse({ description: field(formData, "description") });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const qty = parseQty(field(formData, "qty"));
  const unit = parseUnit(field(formData, "unit"));
  const unitCents = dollarsToCents(field(formData, "unitPrice"));
  if (qty == null) return { error: "Enter a quantity up to 3 decimal places, greater than zero." };
  if (unit == null) return { error: "Enter a unit such as hr, sq ft, lf, or ea." };
  if (unitCents == null) return { error: "Enter a unit price in dollars and cents, up to 1,000,000.00." };
  const room = await prisma.room.findFirst({ where: { id: field(formData, "roomId"), projectId: project.id } });
  if (!room) return { error: "Choose a room on this project." };
  const lineId = field(formData, "lineId");
  const data = { roomId: room.id, kind, description: parsed.data.description, qty, unit, unitCents };
  try {
    if (lineId) {
      const line = await prisma.quoteLine.findFirst({ where: { id: lineId, projectId: project.id } });
      if (!line) return { error: "That line item is no longer on this project." };
      await prisma.quoteLine.update({ where: { id: line.id }, data });
    } else {
      const last = await prisma.quoteLine.aggregate({ where: { projectId: project.id }, _max: { sortOrder: true } });
      await prisma.quoteLine.create({
        data: { ...data, projectId: project.id, sortOrder: (last._max.sortOrder ?? 0) + 1 },
      });
    }
  } catch (error) {
    return { error: dbError(error, "Could not save that line item.") };
  }
  await audit({ actorId: user.id, action: "line.save", entity: "Project", entityId: project.id, meta: { kind, unitCents, qty } });
  redirect(`${projectReturn(user.role.name, project.id, formData, "/lines")}?notice=line-saved`);
}

export async function deleteLineAction(formData: FormData) {
  const { user, project } = await loadProjectDetail(field(formData, "projectId"));
  const line = await prisma.quoteLine.findFirst({ where: { id: field(formData, "lineId"), projectId: project.id } });
  if (!line) redirect(`${projectReturn(user.role.name, project.id, formData, "/lines")}?error=missing`);
  await prisma.quoteLine.delete({ where: { id: line.id } });
  await audit({ actorId: user.id, action: "line.delete", entity: "QuoteLine", entityId: line.id });
  redirect(`${projectReturn(user.role.name, project.id, formData, "/lines")}?notice=line-deleted`);
}

export async function buildQuoteAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { user, project } = await loadProjectDetail(field(formData, "projectId"));
  if (user.role.name !== "USER" && !hasPermission(user, "quotes.build")) redirect("/403");
  const taxRateBps = parsePercentToBps(field(formData, "tax"));
  const markupBps = parsePercentToBps(field(formData, "markup"));
  if (taxRateBps == null || markupBps == null) {
    return { error: "Enter tax and markup as percents, such as 8.25 or 20.00." };
  }
  const count = await prisma.quoteLine.count({ where: { projectId: project.id } });
  if (count === 0) return { error: "Add at least one line item before building a quote." };
  const job = await enqueueJob(JOB_QUOTE_BUILD, {
    projectId: project.id,
    taxRateBps,
    markupBps,
    actorId: user.id,
  });
  await audit({
    actorId: user.id,
    action: "quote.enqueue",
    entity: "Job",
    entityId: job.id,
    meta: { projectId: project.id, taxRateBps, markupBps },
  });
  await processPendingJobs();
  const done = await prisma.job.findUnique({ where: { id: job.id } });
  if (!done || done.status !== "completed") return { error: done?.lastError || "The quote job did not finish." };
  redirect(`${projectReturn(user.role.name, project.id, formData, "/quote")}?notice=quote-built`);
}

export async function setQuoteStatusAction(formData: FormData) {
  const { user, project } = await loadProjectDetail(field(formData, "projectId"));
  const status = field(formData, "status");
  if (!isStatus(status)) redirect(`${projectReturn(user.role.name, project.id, formData, "/quote")}?error=missing`);
  const quote = await prisma.quote.findFirst({ where: { id: field(formData, "quoteId"), projectId: project.id } });
  if (!quote) redirect(`${projectReturn(user.role.name, project.id, formData, "/quote")}?error=missing`);
  await prisma.quote.update({ where: { id: quote.id }, data: { status } });
  await prisma.project.update({ where: { id: project.id }, data: { status } });
  await audit({
    actorId: user.id,
    action: "quote.status",
    entity: "Quote",
    entityId: quote.id,
    meta: { status },
  });
  redirect(`${projectReturn(user.role.name, project.id, formData, "/quote")}?notice=quote-status`);
}
