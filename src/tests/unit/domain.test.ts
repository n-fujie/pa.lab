import { describe, expect, it, vi, afterEach } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });

describe("canonical domain", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });

  it("uses www.painstitute.io and ignores the retired domain if it is still configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://pa.platodesignlab.com");
    const { site, CANONICAL_ORIGIN } = await import("@/lib/site");
    expect(CANONICAL_ORIGIN).toBe("https://www.painstitute.io");
    expect(site.url).toBe("https://www.painstitute.io");
  });

  it("uses the configured canonical origin", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://www.painstitute.io");
    const { site } = await import("@/lib/site");
    expect(site.url).toBe("https://www.painstitute.io");
  });

  it("has no dependency on the retired domain in code, scripts or generated ledgers", () => {
    const files = [...walk(join(process.cwd(), "src")), ...walk(join(process.cwd(), "scripts"))].filter((f) => /\.(ts|tsx|mjs|json)$/.test(f) && !f.includes("/tests/"));
    const hits = files.filter((f) => readFileSync(f, "utf8").replace(/RETIRED_HOSTS = \[[^\]]*\]/, "").includes("pa.platodesignlab.com"));
    expect(hits).toEqual([]);
  });

  it("builds absolute URLs without an /en prefix (English is served at the root)", () => {
    const files = walk(join(process.cwd(), "src")).filter((f) => /\.(ts|tsx)$/.test(f) && !f.includes("/tests/"));
    const hits = files.filter((f) => /\$\{site\.url\}\/(\$\{locale\}|en\/)/.test(readFileSync(f, "utf8")));
    expect(hits).toEqual([]);
  });

  it("redirects requests for the retired host to the same path on the canonical domain", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://www.painstitute.io");
    const { middleware } = await import("@/middleware");
    const { NextRequest } = await import("next/server");
    const res = middleware(new NextRequest("https://pa.platodesignlab.com/en/publications/pp-FUJXES?x=1", { headers: { host: "pa.platodesignlab.com" } }));
    expect(res.status).toBe(308);
    expect(res.headers.get("location")).toBe("https://www.painstitute.io/publications/pp-FUJXES?x=1");
  });
});
