export const PERMISSIONS = [
  ["clients.manage", "Create and edit clients"],
  ["projects.manage", "Create and edit projects, rooms, and line items"],
  ["quotes.build", "Enqueue and run quote builds"],
  ["quotes.export", "Download the quote CSV"],
  ["users.read", "View accounts"],
  ["users.write", "Create and update accounts"],
  ["users.delete", "Delete accounts"],
  ["roles.manage", "Create and edit roles and their permissions"],
  ["audit.read", "Read the audit log"],
  ["jobs.manage", "View the job queue and run pending jobs"],
  ["settings.manage", "Edit workspace settings and the quote writer flag"],
  ["blog.manage", "Write and publish blog posts"],
  ["notifications.manage", "Send and remove notifications"],
  ["messages.read", "Read contact form messages"],
  ["media.manage", "Upload and remove files"],
  ["content.manage", "Edit testimonials and pricing plans"],
] as const;

export type PermissionKey = (typeof PERMISSIONS)[number][0];

export const STAFF_DENIED = new Set<PermissionKey>(["users.delete", "roles.manage"]);

export function hasPermission(
  user: { role: { name: string; permissions: { permission: { key: string } }[] } },
  key: string,
) {
  return user.role.permissions.some((row) => row.permission.key === key);
}

export function canDeleteUsers(user: { role: { name: string; permissions: { permission: { key: string } }[] } }) {
  return user.role.name === "ADMIN" && hasPermission(user, "users.delete");
}

export function canEditRoles(user: { role: { name: string; permissions: { permission: { key: string } }[] } }) {
  return user.role.name === "ADMIN" && hasPermission(user, "roles.manage");
}
