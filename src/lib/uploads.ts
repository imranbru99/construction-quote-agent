import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

export const UPLOAD_ROOT = path.join(process.cwd(), "storage", "uploads");

export function uploadPath(storedName: string) {
  if (!storedName || storedName.includes("..") || storedName.includes("/") || storedName.includes("\\")) return null;
  return path.join(UPLOAD_ROOT, storedName);
}

export async function saveUpload(storedName: string, bytes: Buffer) {
  const full = uploadPath(storedName);
  if (!full) throw new Error("Bad filename.");
  await mkdir(UPLOAD_ROOT, { recursive: true });
  await writeFile(full, bytes);
  return full;
}

export async function removeUpload(storedName: string) {
  const full = uploadPath(storedName);
  if (!full) return;
  await unlink(full).catch(() => undefined);
}
