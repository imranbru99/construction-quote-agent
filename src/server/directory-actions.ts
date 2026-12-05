"use server";

import { redirect } from "next/navigation";
import { audit } from "@/lib/audit";
import { requirePermission } from "@/lib/auth";
import { field, firstIssue } from "@/lib/form";
import type { ActionState } from "@/lib/notices";
import { prisma } from "@/lib/prisma";
import { clientSchema, projectSchema } from "@/lib/validators";

export async function adminSaveClientAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("clients.manage");
  const owner = await prisma.user.findUnique({ where: { id: field(formData, "userId") }, include: { role: true } });
  if (!owner || owner.role.name !== "USER") return { error: "Choose a contractor account." };
  const parsed = clientSchema.safeParse({
    name: field(formData, "name"),
    email: field(formData, "email"),
    phone: field(formData, "phone"),
    billingAddress: field(formData, "billingAddress"),
    notes: field(formData, "notes"),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const id = field(formData, "id");
  if (id) {
    const existing = await prisma.client.findUnique({ where: { id } });
    if (!existing) redirect("/admin/clients?error=missing");
    await prisma.client.update({ where: { id }, data: { ...parsed.data, userId: owner.id } });
    await audit({ actorId: actor.id, action: "client.update", entity: "Client", entityId: id });
  } else {
    const client = await prisma.client.create({ data: { ...parsed.data, userId: owner.id } });
    await audit({ actorId: actor.id, action: "client.create", entity: "Client", entityId: client.id });
  }
  redirect("/admin/clients?notice=client-saved");
}

export async function adminDeleteClientAction(formData: FormData) {
  const actor = await requirePermission("clients.manage");
  const id = field(formData, "id");
  const existing = await prisma.client.findUnique({ where: { id }, include: { _count: { select: { projects: true } } } });
  if (!existing) redirect("/admin/clients?error=missing");
  if (existing._count.projects > 0) redirect("/admin/clients?error=client-has-projects");
  await prisma.client.delete({ where: { id } });
  await audit({ actorId: actor.id, action: "client.delete", entity: "Client", entityId: id });
  redirect("/admin/clients?notice=client-deleted");
}

export async function adminCreateProjectAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("projects.manage");
  const client = await prisma.client.findUnique({ where: { id: field(formData, "clientId") } });
  if (!client) return { error: "Choose a client." };
  const parsed = projectSchema.safeParse({
    name: field(formData, "name"),
    siteAddress: field(formData, "siteAddress"),
    notes: field(formData, "notes"),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const project = await prisma.project.create({
    data: {
      ...parsed.data,
      userId: client.userId,
      clientId: client.id,
      status: "draft",
      rooms: { create: { name: "General conditions", sortOrder: 1 } },
    },
  });
  await audit({ actorId: actor.id, action: "project.create", entity: "Project", entityId: project.id });
  redirect(`/admin/projects/${project.id}?notice=project-saved`);
}
