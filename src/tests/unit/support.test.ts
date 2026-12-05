import { describe, expect, it } from "vitest";
import { offeredLinks, support, STRIPE_LINK, type SupportConfig } from "@/data/support";

describe("support page configuration", () => {
  it("configured links are real Stripe Payment Links", () => {
    for (const u of [support.oneTime.url, support.monthly.url]) if (u) expect(u).toMatch(STRIPE_LINK);
  });
  it("an issued link comes with all the terms shown next to it", () => {
    if (support.oneTime.url) expect(support.oneTime.amount).not.toBeNull();
    if (support.monthly.url) {
      expect(support.monthly.amount).not.toBeNull();
      expect(support.monthly.cancellation).not.toBeNull();
      expect(support.fees).not.toBeNull();
    }
  });
  it("offers no button without a valid link and complete terms", () => {
    const t = { en: "x", ja: "x" };
    const base: SupportConfig = { recipient: t, checkoutName: null, oneTime: { url: null, amount: null }, monthly: { url: null, amount: null, cancellation: null }, fees: null };
    expect(offeredLinks(base).any).toBe(false);
    expect(offeredLinks({ ...base, oneTime: { url: "https://example.com/pay", amount: t } }).any).toBe(false);
    expect(offeredLinks({ ...base, monthly: { url: "https://buy.stripe.com/abc", amount: t, cancellation: t } }).monthly).toBeNull();
    expect(offeredLinks({ ...base, oneTime: { url: "https://buy.stripe.com/abc", amount: t } }).oneTime).not.toBeNull();
  });
  it("makes no unconfirmed legal or tax claims", () => {
    const text = JSON.stringify(support);
    expect(text).not.toMatch(/non-?profit|charit|tax|deductib|非営利|税|控除|寄付金控除/i);
  });
});
