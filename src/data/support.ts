/**
 * Voluntary support for P/A Institute (page: /support).
 *
 * Payment uses Stripe Payment Links. Until a link has been issued in the Stripe dashboard, leave it null:
 * the page then shows "support options are in preparation" and no button. Never put a placeholder URL here.
 *
 * When a link is issued, also fill in its terms exactly as configured in Stripe (amounts, fees, how to cancel).
 * A monthly link is shown only when all of its terms are filled in (checked in src/tests/unit/support.test.ts).
 * Do not add claims about legal form, charitable status or tax deductibility unless they have been confirmed.
 */
export type SupportConfig = {
  /** Who receives the payments: must be the holder of the Stripe account behind the links. */
  recipient: { en: string; ja: string };
  /** The account name Stripe shows on its checkout page (public business name), when it differs from the recipient's name. */
  checkoutName: string | null;
  oneTime: {
    /** https://buy.stripe.com/... or null while not issued. */
    url: string | null;
    /** Amount wording, e.g. "Any amount from ¥500" / "500円から任意の金額". */
    amount: { en: string; ja: string } | null;
  };
  monthly: {
    url: string | null;
    amount: { en: string; ja: string } | null;
    /** How to cancel, e.g. via the Stripe customer portal link sent with the receipt. */
    cancellation: { en: string; ja: string } | null;
  };
  /** Payment processing fees as they apply to these links (who bears them, and how much). */
  fees: { en: string; ja: string } | null;
};

export const support: SupportConfig = {
  recipient: { en: "Naoto Fujie, founder of P/A Institute", ja: "Naoto Fujie（P/A Institute 創設者）" },
  checkoutName: "naotofujie.substack",
  // Issued 2026-12-05: one-time, amount chosen by the supporter, charged in US dollars.
  oneTime: { url: "https://buy.stripe.com/00w4gAck0gIodi4f7E7wA00", amount: { en: "Any amount you choose, in US dollars", ja: "金額は任意（米ドル建て）" } },
  monthly: { url: null, amount: null, cancellation: null },
  fees: null,
};

export const STRIPE_LINK = /^https:\/\/buy\.stripe\.com\/[A-Za-z0-9_-]+$/;

/** A link is offered only when it is a real Stripe Payment Link and every term shown with it is known. */
export function offeredLinks(s: SupportConfig = support) {
  const oneTime = s.oneTime.url && STRIPE_LINK.test(s.oneTime.url) && s.oneTime.amount ? { url: s.oneTime.url, amount: s.oneTime.amount } : null;
  const monthly =
    s.monthly.url && STRIPE_LINK.test(s.monthly.url) && s.monthly.amount && s.monthly.cancellation && s.fees
      ? { url: s.monthly.url, amount: s.monthly.amount, cancellation: s.monthly.cancellation }
      : null;
  return { oneTime, monthly, any: Boolean(oneTime || monthly) };
}
