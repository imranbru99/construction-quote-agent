"use server";

import { compare, hash } from "bcryptjs";
import { redirect } from "next/navigation";
import { audit } from "@/lib/audit";
import type { ActionState } from "@/lib/notices";
import { homeFor, setSessionCookie } from "@/lib/auth";
import { dbError } from "@/lib/db-error";
import { field, firstIssue } from "@/lib/form";
import { prisma } from "@/lib/prisma";
import { safeNextPath } from "@/lib/format";
import { shopSettings } from "@/lib/settings";
import { emailSchema, nameSchema, passwordSchema } from "@/lib/validators";

let dummyHash: string | null = null;

async function fakeHash() {
  if (!dummyHash) dummyHash = await hash("northspan-timing-placeholder", 10);
  return dummyHash;
}

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const emailResult = emailSchema.safeParse(field(formData, "email"));
  const password = field(formData, "password");
  if (!emailResult.success) return { error: firstIssue(emailResult.error) };
  if (!password) return { error: "Enter your password." };
  const email = emailResult.data;
  const since = new Date(Date.now() - 15 * 60 * 1000);
  const failures = await prisma.auditLog.count({
    where: {
      action: "auth.login_failed",
      createdAt: { gte: since },
      meta: { contains: `"email":"${email}"` },
    },
  });
  if (failures >= 8) return { error: "Too many sign-in attempts. Wait 15 minutes and try again." };

  const user = await prisma.user.findUnique({ where: { email }, include: { role: true } });
  const matches = user ? await compare(password, user.passwordHash) : await compare(password, await fakeHash()).then(() => false);
  if (!user || !matches) {
    await audit({
      actorId: user?.id ?? null,
      action: "auth.login_failed",
      entity: "User",
      entityId: user?.id ?? null,
      meta: { email },
    });
    return { error: "Email or password is incorrect." };
  }
  if (!user.active) return { error: "This account is disabled. Ask an administrator to turn it back on." };

  try {
    await setSessionCookie({ sub: user.id, role: user.role.name, email: user.email, sv: user.sessionVersion });
  } catch {
    return { error: "The server is missing a valid JWT_SECRET." };
  }
  await audit({ actorId: user.id, action: "auth.login", entity: "User", entityId: user.id });
  const next = safeNextPath(field(formData, "next"), homeFor(user.role.name));
  if (user.role.name === "USER" && next.startsWith("/admin")) redirect("/app");
  if (user.role.name !== "USER" && next.startsWith("/app")) redirect("/admin");
  redirect(next);
}

export async function registerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (field(formData, "company_website")) return { ok: "Account created. You can open your workspace." };
  const nameResult = nameSchema.safeParse(field(formData, "name"));
  if (!nameResult.success) return { error: firstIssue(nameResult.error) };
  const emailResult = emailSchema.safeParse(field(formData, "email"));
  if (!emailResult.success) return { error: firstIssue(emailResult.error) };
  const passwordResult = passwordSchema.safeParse(field(formData, "password"));
  if (!passwordResult.success) return { error: firstIssue(passwordResult.error) };
  if (field(formData, "confirm") !== passwordResult.data) return { error: "Those passwords do not match." };
  const company = field(formData, "company").trim().slice(0, 80);
  const phone = field(formData, "phone").trim().slice(0, 30);
  const role = await prisma.role.findUnique({ where: { name: "USER" } });
  if (!role) return { error: "Registration is not available until the database is seeded." };
  const settings = await shopSettings();
  try {
    const user = await prisma.user.create({
      data: {
        name: nameResult.data,
        email: emailResult.data,
        passwordHash: await hash(passwordResult.data, 10),
        companyName: company,
        phone,
        roleId: role.id,
        defaultTaxBps: settings.defaultTaxBps,
        defaultMarkupBps: settings.defaultMarkupBps,
      },
    });
    await setSessionCookie({ sub: user.id, role: "USER", email: user.email, sv: 0 });
    await audit({ actorId: user.id, action: "auth.register", entity: "User", entityId: user.id });
  } catch (error) {
    return { error: dbError(error, "Could not create that account.") };
  }
  redirect("/app");
}
