"use server";

import { hash } from "bcryptjs";
import { redirect } from "next/navigation";
import { audit } from "@/lib/audit";
import { requirePermission, requireRoleEditor, requireUserDeleter } from "@/lib/auth";
import { dbError } from "@/lib/db-error";
import { checked, field, firstIssue } from "@/lib/form";
import { processPendingJobs } from "@/lib/jobs";
import type { ActionState } from "@/lib/notices";
import { notify } from "@/lib/notify";
import { PERMISSIONS, type PermissionKey } from "@/lib/permissions";
import { parsePercentToBps } from "@/lib/parse";
import { prisma } from "@/lib/prisma";
import { saveSetting } from "@/lib/settings";
import { emailSchema, nameSchema, passwordSchema, roleNameSchema } from "@/lib/validators";

const permissionKeys = new Set<string>(PERMISSIONS.map(([key]) => key));

export async function saveWorkspaceSettingsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requirePermission("settings.manage");
  const tax = parsePercentToBps(field(formData, "defaultTax"));
  const markup = parsePercentToBps(field(formData, "defaultMarkup"));
  const days = Number(field(formData, "quoteValidityDays"));
  const support = emailSchema.safeParse(field(formData, "supportEmail"));
  const product = nameSchema.safeParse(field(formData, "productName"));
  if (tax == null || markup == null) return { error: "Enter default tax and markup as percents." };
  if (!Number.isInteger(days) || days < 1 || days > 365) return { error: "Validity must be a whole number of days from 1 to 365." };
  if (!support.success) return { error: firstIssue(support.error) };
  if (!product.success) return { error: firstIssue(product.error) };
  await saveSetting("quoteWriterEnabled", checked(formData, "quoteWriterEnabled") ? "true" : "false");
  await saveSetting("defaultTaxBps", String(tax));
  await saveSetting("defaultMarkupBps", String(markup));
  await saveSetting("quoteValidityDays", String(days));
  await saveSetting("supportEmail", support.data);
  await saveSetting("productName", product.data);
  await audit({
    actorId: user.id,
    action: "settings.update",
    entity: "Setting",
    meta: { quoteWriterEnabled: checked(formData, "quoteWriterEnabled"), tax, markup, days },
  });
  redirect("/admin/settings?notice=workspace-saved");
}

export async function runJobsAction() {
  const user = await requirePermission("jobs.manage");
  const result = await processPendingJobs();
  await audit({
    actorId: user.id,
    action: "jobs.run",
    entity: "Job",
    meta: result,
  });
  redirect(`/admin/jobs?notice=jobs-ran&processed=${result.processed}&failed=${result.failed}&built=${result.quotesBuilt}`);
}

export async function retryJobAction(formData: FormData) {
  const user = await requirePermission("jobs.manage");
  const id = field(formData, "id");
  const job = await prisma.job.findUnique({ where: { id } });
  if (!job) redirect("/admin/jobs?error=missing");
  await prisma.job.update({
    where: { id },
    data: { status: "pending", lastError: null, finishedAt: null, runAt: new Date() },
  });
  await processPendingJobs();
  await audit({ actorId: user.id, action: "jobs.retry", entity: "Job", entityId: id });
  redirect("/admin/jobs?notice=job-retried");
}

export async function createUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("users.write");
  const name = nameSchema.safeParse(field(formData, "name"));
  const email = emailSchema.safeParse(field(formData, "email"));
  const password = passwordSchema.safeParse(field(formData, "password"));
  if (!name.success) return { error: firstIssue(name.error) };
  if (!email.success) return { error: firstIssue(email.error) };
  if (!password.success) return { error: firstIssue(password.error) };
  const role = await prisma.role.findUnique({ where: { id: field(formData, "roleId") } });
  if (!role) return { error: "Choose a role." };
  if (actor.role.name !== "ADMIN" && role.name === "ADMIN") return { error: "Only an administrator can create another administrator." };
  try {
    const user = await prisma.user.create({
      data: {
        name: name.data,
        email: email.data,
        passwordHash: await hash(password.data, 10),
        phone: field(formData, "phone").trim().slice(0, 30),
        companyName: field(formData, "company").trim().slice(0, 80),
        roleId: role.id,
        active: checked(formData, "active"),
      },
    });
    await audit({ actorId: actor.id, action: "user.create", entity: "User", entityId: user.id });
  } catch (error) {
    return { error: dbError(error, "Could not create that account.") };
  }
  redirect("/admin/users?notice=user-saved");
}

export async function updateUserAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("users.write");
  const id = field(formData, "id");
  const existing = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!existing) redirect("/admin/users?error=missing");
  const name = nameSchema.safeParse(field(formData, "name"));
  const email = emailSchema.safeParse(field(formData, "email"));
  if (!name.success) return { error: firstIssue(name.error) };
  if (!email.success) return { error: firstIssue(email.error) };
  const role = await prisma.role.findUnique({ where: { id: field(formData, "roleId") } });
  if (!role) return { error: "Choose a role." };
  if (actor.role.name !== "ADMIN" && (existing.role.name === "ADMIN" || role.name === "ADMIN")) {
    return { error: "Only an administrator can change an administrator account." };
  }
  const active = checked(formData, "active");
  if (existing.role.name === "ADMIN" && existing.active && !active) {
    const admins = await prisma.user.count({ where: { active: true, role: { name: "ADMIN" }, NOT: { id } } });
    if (admins === 0) return { error: "Keep at least one active administrator." };
  }
  const password = field(formData, "password");
  let passwordHash: string | undefined;
  if (password) {
    const parsed = passwordSchema.safeParse(password);
    if (!parsed.success) return { error: firstIssue(parsed.error) };
    passwordHash = await hash(parsed.data, 10);
  }
  const bumpSession = Boolean(passwordHash) || role.id !== existing.roleId;
  try {
    await prisma.user.update({
      where: { id },
      data: {
        name: name.data,
        email: email.data,
        phone: field(formData, "phone").trim().slice(0, 30),
        companyName: field(formData, "company").trim().slice(0, 80),
        roleId: role.id,
        active,
        ...(passwordHash ? { passwordHash } : {}),
        ...(bumpSession ? { sessionVersion: { increment: 1 } } : {}),
      },
    });
  } catch (error) {
    return { error: dbError(error, "Could not update that account.") };
  }
  await audit({ actorId: actor.id, action: "user.update", entity: "User", entityId: id, meta: { role: role.name, active } });
  redirect("/admin/users?notice=user-saved");
}

export async function deleteUserAction(formData: FormData) {
  const actor = await requireUserDeleter();
  const id = field(formData, "id");
  if (id === actor.id) redirect("/admin/users?error=own-account");
  const existing = await prisma.user.findUnique({
    where: { id },
    include: { role: true, _count: { select: { clients: true, projects: true } } },
  });
  if (!existing) redirect("/admin/users?error=missing");
  if (existing.role.name === "ADMIN") {
    const admins = await prisma.user.count({ where: { role: { name: "ADMIN" }, NOT: { id } } });
    if (admins === 0) redirect("/admin/users?error=last-admin");
  }
  if (existing._count.clients > 0 || existing._count.projects > 0) redirect("/admin/users?error=has-work");
  await prisma.user.delete({ where: { id } });
  await audit({ actorId: actor.id, action: "user.delete", entity: "User", entityId: id });
  redirect("/admin/users?notice=user-deleted");
}

export async function createRoleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireRoleEditor();
  const name = roleNameSchema.safeParse(field(formData, "name"));
  if (!name.success) return { error: firstIssue(name.error) };
  const description = field(formData, "description").trim().slice(0, 200);
  if (description.length < 8) return { error: "Describe what this role is for." };
  const keys = selectedPermissions(formData);
  try {
    const role = await prisma.role.create({
      data: {
        name: name.data,
        description,
        permissions: { create: keys.map((key) => ({ permission: { connect: { key } } })) },
      },
    });
    await audit({ actorId: actor.id, action: "role.create", entity: "Role", entityId: role.id });
  } catch (error) {
    return { error: dbError(error, "Could not create that role.") };
  }
  redirect("/admin/roles?notice=role-saved");
}

export async function updateRoleAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requireRoleEditor();
  const id = field(formData, "id");
  const role = await prisma.role.findUnique({ where: { id } });
  if (!role) redirect("/admin/roles?error=missing");
  const description = field(formData, "description").trim().slice(0, 200);
  if (description.length < 8) return { error: "Describe what this role is for." };
  let keys = selectedPermissions(formData);
  if (role.name === "ADMIN") keys = PERMISSIONS.map(([key]) => key);
  if (role.name === "STAFF") keys = keys.filter((key) => key !== "users.delete" && key !== "roles.manage");
  await prisma.rolePermission.deleteMany({ where: { roleId: id } });
  if (keys.length) {
    const permissions = await prisma.permission.findMany({ where: { key: { in: keys } } });
    await prisma.rolePermission.createMany({
      data: permissions.map((permission) => ({ roleId: id, permissionId: permission.id })),
    });
  }
  await prisma.role.update({ where: { id }, data: { description } });
  await prisma.user.updateMany({ where: { roleId: id }, data: { sessionVersion: { increment: 1 } } });
  await audit({ actorId: actor.id, action: "role.update", entity: "Role", entityId: id, meta: { keys } });
  redirect("/admin/roles?notice=role-saved");
}

export async function deleteRoleAction(formData: FormData) {
  const actor = await requireRoleEditor();
  const id = field(formData, "id");
  const role = await prisma.role.findUnique({ where: { id }, include: { _count: { select: { users: true } } } });
  if (!role) redirect("/admin/roles?error=missing");
  if (role.system) redirect("/admin/roles?error=system-role");
  if (role._count.users > 0) redirect("/admin/roles?error=role-in-use");
  await prisma.role.delete({ where: { id } });
  await audit({ actorId: actor.id, action: "role.delete", entity: "Role", entityId: id });
  redirect("/admin/roles?notice=role-deleted");
}

function selectedPermissions(formData: FormData): PermissionKey[] {
  return formData
    .getAll("perm")
    .filter((value): value is string => typeof value === "string" && permissionKeys.has(value)) as PermissionKey[];
}

export async function sendNotificationAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("notifications.manage");
  const title = field(formData, "title").trim();
  const body = field(formData, "body").trim();
  if (title.length < 4 || title.length > 120) return { error: "Write a title between 4 and 120 characters." };
  if (body.length < 4 || body.length > 1000) return { error: "Write a message between 4 and 1000 characters." };
  const user = await prisma.user.findUnique({ where: { id: field(formData, "userId") } });
  if (!user) return { error: "Choose a recipient." };
  await notify(user.id, title, body, field(formData, "href").trim() || undefined);
  await audit({ actorId: actor.id, action: "notification.create", entity: "Notification", meta: { userId: user.id } });
  redirect("/admin/notifications?notice=note-sent");
}

export async function deleteNotificationAction(formData: FormData) {
  const actor = await requirePermission("notifications.manage");
  const id = field(formData, "id");
  await prisma.notification.delete({ where: { id } }).catch(() => undefined);
  await audit({ actorId: actor.id, action: "notification.delete", entity: "Notification", entityId: id });
  redirect("/admin/notifications?notice=note-deleted");
}

export async function deleteContactAction(formData: FormData) {
  const actor = await requirePermission("messages.read");
  const id = field(formData, "id");
  await prisma.contactMessage.delete({ where: { id } }).catch(() => undefined);
  await audit({ actorId: actor.id, action: "contact.delete", entity: "ContactMessage", entityId: id });
  redirect("/admin/contacts?notice=message-deleted");
}
