"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { audit } from "@/lib/audit";
import { requirePermission } from "@/lib/auth";
import { dbError } from "@/lib/db-error";
import { checked, field, firstIssue } from "@/lib/form";
import type { ActionState } from "@/lib/notices";
import { dollarsToCents } from "@/lib/parse";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/format";
import { removeUpload, saveUpload } from "@/lib/uploads";
import { nameSchema, postSchema } from "@/lib/validators";

export async function savePostAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("blog.manage");
  const parsed = postSchema.safeParse({
    title: field(formData, "title"),
    slug: field(formData, "slug"),
    excerpt: field(formData, "excerpt"),
    content: field(formData, "content"),
    authorName: field(formData, "authorName"),
  });
  if (!parsed.success) return { error: firstIssue(parsed.error) };
  const slug = slugify(parsed.data.slug || parsed.data.title);
  if (!slug) return { error: "The title needs a usable slug." };
  const published = checked(formData, "published");
  const id = field(formData, "id");
  try {
    if (id) {
      const existing = await prisma.blogPost.findUnique({ where: { id } });
      if (!existing) return { error: "That post is no longer there." };
      await prisma.blogPost.update({
        where: { id },
        data: {
          ...parsed.data,
          slug,
          published,
          publishedAt: published ? existing.publishedAt ?? new Date() : null,
        },
      });
    } else {
      await prisma.blogPost.create({
        data: {
          ...parsed.data,
          slug,
          published,
          publishedAt: published ? new Date() : null,
        },
      });
    }
  } catch (error) {
    return { error: dbError(error, "Could not save that post.") };
  }
  await audit({ actorId: actor.id, action: "blog.save", entity: "BlogPost", entityId: id || slug });
  redirect("/admin/blog?notice=post-saved");
}

export async function deletePostAction(formData: FormData) {
  const actor = await requirePermission("blog.manage");
  const id = field(formData, "id");
  await prisma.blogPost.delete({ where: { id } }).catch(() => undefined);
  await audit({ actorId: actor.id, action: "blog.delete", entity: "BlogPost", entityId: id });
  redirect("/admin/blog?notice=post-deleted");
}

export async function saveTestimonialAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("content.manage");
  const name = nameSchema.safeParse(field(formData, "name"));
  if (!name.success) return { error: firstIssue(name.error) };
  const role = field(formData, "role").trim();
  const company = field(formData, "company").trim();
  const quote = field(formData, "quote").trim();
  if (role.length < 2 || company.length < 2) return { error: "Add a role and a company." };
  if (quote.length < 20 || quote.length > 600) return { error: "The quote should be between 20 and 600 characters." };
  const sortOrder = Number(field(formData, "sortOrder") || "0");
  if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 99) return { error: "Sort order must be 0 to 99." };
  const id = field(formData, "id");
  const data = { name: name.data, role, company, quote, published: checked(formData, "published"), sortOrder };
  if (id) await prisma.testimonial.update({ where: { id }, data });
  else await prisma.testimonial.create({ data });
  await audit({ actorId: actor.id, action: "testimonial.save", entity: "Testimonial", entityId: id || name.data });
  redirect("/admin/testimonials?notice=testimonial-saved");
}

export async function deleteTestimonialAction(formData: FormData) {
  const actor = await requirePermission("content.manage");
  const id = field(formData, "id");
  await prisma.testimonial.delete({ where: { id } }).catch(() => undefined);
  await audit({ actorId: actor.id, action: "testimonial.delete", entity: "Testimonial", entityId: id });
  redirect("/admin/testimonials?notice=testimonial-deleted");
}

export async function savePlanAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("content.manage");
  const name = nameSchema.safeParse(field(formData, "name"));
  if (!name.success) return { error: firstIssue(name.error) };
  const priceCents = dollarsToCents(field(formData, "price"), true);
  if (priceCents == null) return { error: "Enter a price in dollars, or 0 for a free plan." };
  const description = field(formData, "description").trim();
  if (description.length < 12 || description.length > 240) return { error: "Describe the plan in 12 to 240 characters." };
  const features = field(formData, "features")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 12);
  if (features.length === 0) return { error: "Add at least one feature, one per line." };
  const sortOrder = Number(field(formData, "sortOrder") || "0");
  if (!Number.isInteger(sortOrder)) return { error: "Sort order must be a whole number." };
  const data = {
    name: name.data,
    priceCents,
    interval: "month",
    description,
    features: JSON.stringify(features),
    highlighted: checked(formData, "highlighted"),
    sortOrder,
  };
  const id = field(formData, "id");
  try {
    if (id) await prisma.pricingPlan.update({ where: { id }, data });
    else await prisma.pricingPlan.create({ data });
  } catch (error) {
    return { error: dbError(error, "Could not save that plan.") };
  }
  await audit({ actorId: actor.id, action: "plan.save", entity: "PricingPlan", entityId: id || name.data });
  redirect("/admin/pricing?notice=plan-saved");
}

export async function deletePlanAction(formData: FormData) {
  const actor = await requirePermission("content.manage");
  const id = field(formData, "id");
  await prisma.pricingPlan.delete({ where: { id } }).catch(() => undefined);
  await audit({ actorId: actor.id, action: "plan.delete", entity: "PricingPlan", entityId: id });
  redirect("/admin/pricing?notice=plan-deleted");
}

const ALLOWED = new Map<string, string>([
  ["image/png", "png"],
  ["image/jpeg", "jpg"],
  ["image/webp", "webp"],
  ["application/pdf", "pdf"],
]);

export async function uploadMediaAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const actor = await requirePermission("media.manage");
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a PNG, JPEG, WebP, or PDF." };
  if (file.size > 2 * 1024 * 1024) return { error: "Keep files at or under 2 MB." };
  const ext = ALLOWED.get(file.type);
  if (!ext) return { error: "Use a PNG, JPEG, WebP, or PDF." };
  const alt = field(formData, "alt").trim().slice(0, 160);
  if (alt.length < 3) return { error: "Add a short description of the file." };
  const storedName = `${randomBytes(8).toString("hex")}.${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());
  await saveUpload(storedName, bytes);
  const asset = await prisma.mediaAsset.create({
    data: {
      filename: file.name.slice(0, 120) || `upload.${ext}`,
      storedName,
      mimeType: file.type,
      url: "pending",
      size: file.size,
      alt,
      uploadedById: actor.id,
    },
  });
  await prisma.mediaAsset.update({ where: { id: asset.id }, data: { url: `/api/media/${asset.id}` } });
  await audit({ actorId: actor.id, action: "media.upload", entity: "MediaAsset", entityId: asset.id });
  redirect("/admin/media?notice=media-saved");
}

export async function deleteMediaAction(formData: FormData) {
  const actor = await requirePermission("media.manage");
  const id = field(formData, "id");
  const asset = await prisma.mediaAsset.findUnique({ where: { id } });
  if (!asset) redirect("/admin/media?error=missing");
  if (asset.storedName) await removeUpload(asset.storedName);
  await prisma.mediaAsset.delete({ where: { id } });
  await audit({ actorId: actor.id, action: "media.delete", entity: "MediaAsset", entityId: id });
  redirect("/admin/media?notice=media-deleted");
}
