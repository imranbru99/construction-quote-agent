import type { Prisma } from "@prisma/client";
import { redirect } from "next/navigation";
import { requireContractor, requireUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

export const projectInclude = {
  client: true,
  user: true,
  rooms: { orderBy: { sortOrder: "asc" } },
  lines: { include: { room: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
  quotes: { orderBy: { createdAt: "desc" } },
} satisfies Prisma.ProjectInclude;

export async function loadProjectDetail(projectId: string) {
  const user = await requireUser();
  const project = await prisma.project.findUnique({ where: { id: projectId }, include: projectInclude });
  const desk = user.role.name !== "USER";
  if (!project) redirect(desk ? "/admin/projects?error=missing" : "/app/projects?error=missing");
  if (!desk && project.userId !== user.id) redirect("/403");
  if (desk && !hasPermission(user, "projects.manage")) redirect("/403");
  return { user, project };
}

export async function loadOwnClient(id: string) {
  const user = await requireContractor();
  const client = await prisma.client.findFirst({
    where: { id, userId: user.id },
    include: { projects: { orderBy: { updatedAt: "desc" } } },
  });
  if (!client) redirect("/app/clients?error=missing");
  return { user, client };
}
