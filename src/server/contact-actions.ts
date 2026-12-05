"use server";

import { audit } from "@/lib/audit";
import type { ActionState } from "@/lib/notices";
import { field, firstIssue } from "@/lib/form";
import { prisma } from "@/lib/prisma";
import { contactSchema } from "@/lib/validators";

export async function contactAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  if (field(formData, "company_website")) return { ok: "Message received. We will reply by email." };
  const parsed = contactSchema.safeParse({
    name: field(formData, "name"),
    email: field(formData, "email"),
    phone: field(formData, "phone"),
    company: field(formData, "company"),
    subject: field(formData, "subject"),
    body: field(formData, "message"),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const message = await prisma.contactMessage.create({ data: parsed.data });
  await audit({ action: "contact.create", entity: "ContactMessage", entityId: message.id, meta: { email: parsed.data.email } });
  return { ok: "Message received. We will reply by email." };
}
