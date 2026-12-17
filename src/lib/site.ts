/** The canonical domain of P/A Institute (since 6 December 2026). The former domain redirects here. */
export const CANONICAL_ORIGIN = "https://www.painstitute.io";
export const RETIRED_HOSTS = ["pa.platodesignlab.com"];

/**
 * NEXT_PUBLIC_SITE_URL is set in production to CANONICAL_ORIGIN. A value naming a retired host is ignored,
 * so a stale environment setting can never put the old domain back into canonical URLs or citations.
 */
const envUrl = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
const envOk = envUrl && !RETIRED_HOSTS.some((h) => envUrl.includes(h));
const isDev = process.env.NODE_ENV === "development";
export const site = {
  // A retired host in the environment is replaced by the canonical origin. Only `next dev` falls back to localhost:
  // production builds (Cloudflare has no VERCEL_ENV) must always carry the real domain, be indexable and allow crawlers.
  url: envOk ? envUrl : isDev ? "http://localhost:3000" : CANONICAL_ORIGIN,
  urlConfigured: Boolean(envOk) || !isDev,
  archiveUrl: process.env.NEXT_PUBLIC_ARCHIVE_URL || "https://archive.platodesignlab.com",
  personalUrl: process.env.NEXT_PUBLIC_PERSONAL_URL || "https://nfujie.painstitute.io",
  contactEmail: "philaicontact@icloud.com",
  orcid: "https://orcid.org/0009-0003-0435-181X",
  github: "https://github.com/n-fujie",
  philpapers: "https://philpapers.org/profile/240588",
  /** Social links supplied by the author. */
  social: [
    { label: "X / @painstitute_org", url: "https://x.com/painstitute_org" },
    { label: "Patreon / xenoantiphilosophy", url: "https://www.patreon.com/cw/xenoantiphilosophy" },
  ],
};
