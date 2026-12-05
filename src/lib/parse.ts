export function parseQty(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d{1,6}(\.\d{1,3})?$/.test(trimmed)) return null;
  const [whole, frac = ""] = trimmed.split(".");
  const milli = Number(whole) * 1000 + Number(frac.padEnd(3, "0"));
  if (!Number.isSafeInteger(milli) || milli <= 0 || milli > 1_000_000_000) return null;
  return milli / 1000;
}

export function dollarsToCents(raw: string, allowZero = false): number | null {
  const trimmed = raw.trim().replace(/[$,]/g, "");
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(trimmed)) return null;
  const [whole, frac = ""] = trimmed.split(".");
  const cents = Number(whole) * 100 + Number(frac.padEnd(2, "0"));
  const min = allowZero ? 0 : 1;
  if (!Number.isSafeInteger(cents) || cents < min || cents > 100_000_000) return null;
  return cents;
}

export function centsToInput(cents: number) {
  return (cents / 100).toFixed(2);
}

export function parsePercentToBps(raw: string): number | null {
  const trimmed = raw.trim().replace(/%/g, "");
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(trimmed)) return null;
  const [whole, frac = ""] = trimmed.split(".");
  const bps = Number(whole) * 100 + Number(frac.padEnd(2, "0"));
  if (!Number.isInteger(bps) || bps < 0 || bps > 10000) return null;
  return bps;
}

export function parseUnit(raw: string): string | null {
  const unit = raw.trim().toLowerCase().replace(/\s+/g, " ");
  if (!/^[a-z][a-z ]{0,15}$/.test(unit)) return null;
  return unit;
}
