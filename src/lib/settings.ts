import { prisma } from "@/lib/prisma";

export async function getSetting(key: string, fallback = "") {
  const row = await prisma.setting.findUnique({ where: { key } });
  return row?.value ?? fallback;
}

export async function getFlag(key: string, fallback = true) {
  const value = await getSetting(key, fallback ? "true" : "false");
  return value === "true" || value === "1";
}

export async function saveSetting(key: string, value: string) {
  await prisma.setting.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });
}

export async function shopSettings() {
  const [quoteWriterEnabled, productName, supportEmail, defaultTaxBps, defaultMarkupBps, quoteValidityDays] =
    await Promise.all([
      getFlag("quoteWriterEnabled", true),
      getSetting("productName", "Northspan Quote"),
      getSetting("supportEmail", "hello@northspan.test"),
      getSetting("defaultTaxBps", "825"),
      getSetting("defaultMarkupBps", "2000"),
      getSetting("quoteValidityDays", "30"),
    ]);
  return {
    quoteWriterEnabled,
    productName,
    supportEmail,
    defaultTaxBps: numberSetting(defaultTaxBps, 825),
    defaultMarkupBps: numberSetting(defaultMarkupBps, 2000),
    quoteValidityDays: numberSetting(quoteValidityDays, 30),
  };
}

function numberSetting(value: string, fallback: number) {
  const parsed = Number(value);
  return Number.isInteger(parsed) ? parsed : fallback;
}
