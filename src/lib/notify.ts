import { prisma } from "@/lib/prisma";

export async function notify(userId: string, title: string, body: string, href?: string) {
  await prisma.notification.create({
    data: { userId, title, body, href: href ?? null },
  });
}
