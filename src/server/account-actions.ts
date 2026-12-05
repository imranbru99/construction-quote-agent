"use server";

import { compare, hash } from "bcryptjs";
import { redirect } from "next/navigation";
import { audit } from "@/lib/audit";
import { requireContractor, setSessionCookie } from "@/lib/auth";
import { dbError } from "@/lib/db-error";
import { field, firstIssue } from "@/lib/form";
import type { ActionState } from "@/lib/notices";
import { parsePercentToBps } from "@/lib/parse";
import { prisma } from "@/lib/prisma";
import { passwordSchema, profileSchema } from "@/lib/validators";

export async function updateProfileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireContractor();
  const parsed = profileSchema.safeParse({
    name: field(formData, "name"),
    email: field(formData, "email"),
    phone: field(formData, "phone"),
    companyName: field(formData, "companyName"),
    licenseNo: field(formData, "licenseNo"),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  try {
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: parsed.data,
      include: { role: true },
    });
    await setSessionCookie({
      sub: updated.id,
      role: updated.role.name,
      email: updated.email,
      sv: updated.sessionVersion,
    });
    await audit({ actorId: user.id, action: "profile.update", entity: "User", entityId: user.id });
  } catch (error) {
    return { error: dbError(error, "Could not save your profile.") };
  }
  redirect("/app/profile?notice=profile-saved");
}

export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireContractor();
  const current = field(formData, "current");
  const parsed = passwordSchema.safeParse(field(formData, "password"));
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  if (field(formData, "confirm") !== parsed.data) return { error: "Those passwords do not match." };
  const row = await prisma.user.findUnique({ where: { id: user.id }, include: { role: true } });
  if (!row || !(await compare(current, row.passwordHash))) return { error: "Current password is incorrect." };
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hash(parsed.data, 10), sessionVersion: { increment: 1 } },
    include: { role: true },
  });
  await setSessionCookie({ sub: updated.id, role: updated.role.name, email: updated.email, sv: updated.sessionVersion });
  await audit({ actorId: user.id, action: "profile.password", entity: "User", entityId: user.id });
  redirect("/app/profile?notice=password-saved");
}

export async function updateEstimatorSettingsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireContractor();
  const tax = parsePercentToBps(field(formData, "tax"));
  const markup = parsePercentToBps(field(formData, "markup"));
  if (tax == null || markup == null) return { error: "Enter tax and markup as percents, such as 8.25 or 20.00." };
  await prisma.user.update({
    where: { id: user.id },
    data: { defaultTaxBps: tax, defaultMarkupBps: markup },
  });
  await audit({
    actorId: user.id,
    action: "settings.estimator",
    entity: "User",
    entityId: user.id,
    meta: { tax, markup },
  });
  redirect("/app/settings?notice=settings-saved");
}

export async function markNotificationReadAction(formData: FormData) {
  const user = await requireContractor();
  const id = field(formData, "id");
  await prisma.notification.updateMany({ where: { id, userId: user.id }, data: { read: true } });
  redirect("/app?notice=note-read");
}
