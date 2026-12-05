export type ActionState = {
  error?: string;
  ok?: string;
};

export const NOTICES: Record<string, string> = {
  "client-saved": "Client saved.",
  "client-deleted": "Client deleted.",
  "project-saved": "Project saved. A General conditions room is ready for line items.",
  "project-updated": "Project updated.",
  "project-deleted": "Project deleted.",
  "room-saved": "Room saved.",
  "room-deleted": "Room and its line items were deleted.",
  "line-saved": "Line item saved.",
  "line-deleted": "Line item deleted.",
  "quote-built": "Quote calculated and saved.",
  "quote-status": "Status updated on the quote and the project.",
  "profile-saved": "Profile saved.",
  "password-saved": "Password updated. Other sessions were signed out.",
  "settings-saved": "Estimator defaults saved.",
  "user-saved": "Account saved.",
  "user-deleted": "Account deleted.",
  "role-saved": "Role saved.",
  "role-deleted": "Role deleted.",
  "jobs-ran": "The job runner finished.",
  "job-retried": "Job queued again and the runner was started.",
  "post-saved": "Post saved.",
  "post-deleted": "Post deleted.",
  "note-sent": "Notification sent.",
  "note-deleted": "Notification deleted.",
  "note-read": "Notification marked read.",
  "message-deleted": "Message deleted.",
  "testimonial-saved": "Testimonial saved.",
  "testimonial-deleted": "Testimonial deleted.",
  "plan-saved": "Plan saved.",
  "plan-deleted": "Plan deleted.",
  "media-saved": "File saved.",
  "media-deleted": "File deleted.",
  "workspace-saved": "Workspace settings saved.",
};

export const ERRORS: Record<string, string> = {
  missing: "That record is no longer there.",
  forbidden: "You do not have permission to do that.",
  "has-work": "Delete this account's clients and projects before deleting the account.",
  "last-admin": "Keep at least one active administrator.",
  "own-account": "You cannot delete the account you are signed in with.",
  "system-role": "Built-in roles stay on the books. You can still edit their permissions.",
  "role-in-use": "Reassign people on this role before deleting it.",
  "client-has-projects": "Delete this client's projects before deleting the client.",
  "bad-owner": "That client does not belong to the selected contractor.",
};
