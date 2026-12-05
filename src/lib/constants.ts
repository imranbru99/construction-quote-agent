export const JOB_QUOTE_BUILD = "QUOTE_BUILD";

export const STATUSES = ["draft", "sent", "accepted", "declined"] as const;
export type WorkStatus = (typeof STATUSES)[number];

export const LINE_KINDS = ["labor", "material"] as const;
export type LineKind = (typeof LINE_KINDS)[number];

export const SHOP_ZONE = "America/Chicago";

export function isStatus(value: string): value is WorkStatus {
  return STATUSES.includes(value as WorkStatus);
}

export function isLineKind(value: string): value is LineKind {
  return LINE_KINDS.includes(value as LineKind);
}

export function statusLabel(status: string) {
  if (status === "draft") return "Draft";
  if (status === "sent") return "Sent";
  if (status === "accepted") return "Accepted";
  if (status === "declined") return "Declined";
  return status;
}
