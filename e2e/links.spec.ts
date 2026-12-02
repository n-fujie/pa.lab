import { expect, test, type Page } from "@playwright/test";

const locales = ["en", "ja"] as const;
const pages = ["", "/research", "/publications", "/books", "/systems", "/about", "/research/programmes/operational-shape-realism", "/experiments"];
const externalHosts = /^https:\/\/(zenodo\.org|doi\.org|philpapers\.org|philarchive\.org|www\.amazon\.co\.uk|orcid\.org|github\.com|x\.com|www\.patreon\.com|apps\.apple\.com|[a-z0-9-]+\.platodesignlab\.com|www\.platodesignlab\.com|[a-z0-9-]+\.vercel\.app)\//;

/** External destinations are answered locally, so a click is tested without depending on (or loading) third-party sites. */
async function stubExternal(page: Page) {
  const own = new URL(process.env.BASE_URL ?? "http://localhost:3100").host;
  await page.route(
    (url) => url.host !== own && externalHosts.test(url.toString()),
    (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<title>stub</title>stub" }),
  );
}

const isMobile = (page: Page) => (page.viewportSize()?.width ?? 1280) < 1024;

for (const locale of locales) {
  test.describe(`${locale}`, () => {
    for (const p of pages) {
      test(`anchors are real links and not covered: /${locale}${p}`, async ({ page }) => {
        await page.goto(`/${locale}${p}`);
        const bad = await page.$$eval("a", (as) =>
          as
            .map((a) => ({ href: a.getAttribute("href"), text: (a.textContent ?? "").trim() || a.getAttribute("aria-label") || "" }))
            .filter((a) => a.href === null || a.href === "" || a.href === "#" || /^javascript:/i.test(a.href) || !a.text),
        );
        expect(bad).toEqual([]);
        // Each visible link must be the element under its own centre (no overlay, pointer-events or z-index trap).
        const covered = await page.$$eval("main a, footer a", (as) => {
          const out: string[] = [];
          for (const a of as.slice(0, 120) as HTMLAnchorElement[]) {
            a.scrollIntoView({ block: "center" });
            const r = a.getClientRects()[0];
            if (!r || r.width === 0 || r.height === 0) continue;
            const el = document.elementFromPoint(r.left + Math.min(r.width / 2, 8), r.top + r.height / 2);
            if (el && !a.contains(el) && !el.contains(a)) out.push(`${a.getAttribute("href")} covered by <${el.tagName.toLowerCase()} class="${el.className}">`);
            if (getComputedStyle(a).pointerEvents === "none") out.push(`${a.getAttribute("href")} has pointer-events: none`);
          }
          return out;
        });
        expect(covered).toEqual([]);
      });
    }

    for (const t of ["research", "publications", "books", "systems", "about"]) {
      test(`primary navigation: ${t}`, async ({ page }) => {
        await page.goto(`/${locale}`, { waitUntil: "domcontentloaded" });
        if (isMobile(page)) await page.getByRole("button", { name: /menu/i }).click();
        const link = page.locator(`nav[aria-label="Primary"]:visible a[href="/${locale}/${t}"]`).first();
        await expect(link).toBeVisible();
        await link.click();
        await expect(page).toHaveURL(new RegExp(`/${locale}/${t}$`), { timeout: 30_000 });
        await expect(page.locator("main h1")).toBeVisible();
      });
    }

    test("language switch keeps the page", async ({ page }) => {
      const other = locale === "en" ? "ja" : "en";
      await page.goto(`/${locale}/publications`);
      await page.locator(`a[hreflang="${other}"]`).first().click();
      await expect(page).toHaveURL(new RegExp(`/${other}/publications$`));
      await expect(page.locator("html")).toHaveAttribute("lang", other);
    });

    test("publication titles open their own page", async ({ page }) => {
      await stubExternal(page);
      await page.goto(`/${locale}/publications`);
      const titles = page.locator("main ul > li > p:not(.mono) > a:first-child");
      await expect(titles.first()).toBeVisible();
      const n = Math.min(await titles.count(), 4);
      for (let i = 0; i < n; i++) {
        await page.goto(`/${locale}/publications`);
        const a = titles.nth(i);
        const href = await a.getAttribute("href");
        expect(href).toMatch(/^(https:\/\/(zenodo\.org\/records\/\d+|doi\.org\/10\.|philpapers\.org\/rec\/|philarchive\.org\/rec\/)|\/(en|ja)\/publications\/)/);
        await a.click();
        await page.waitForURL((u) => u.toString().startsWith(href!.startsWith("/") ? new URL(href!, page.url()).toString() : href!));
      }
    });

    test("record page lists its sources and unverified links are labelled", async ({ page }) => {
      await page.goto(`/${locale}/publications/zenodo-24734157`);
      const zen = page.locator('main a[href="https://zenodo.org/records/24734157"]').first();
      await expect(zen).toBeVisible();
      const pp = page.locator('main a[href^="https://philpapers.org/rec/"]').first();
      if (await pp.count()) await expect(pp).toContainText(locale === "ja" ? "未確認" : "unverified");
    });

    test("footer links: X account and identifiers", async ({ page }) => {
      await page.goto(`/${locale}`);
      await expect(page.locator('footer a[href="https://x.com/painstitute_org"]')).toHaveCount(1);
      await expect(page.locator('footer a[href="https://orcid.org/0009-0003-0435-181X"]')).toHaveCount(1);
    });

    test("book page links to its Amazon product page", async ({ page }) => {
      await stubExternal(page);
      await page.goto(`/${locale}/books`);
      await page.locator("main ul li h3 a").first().click();
      const amazon = page.locator('main a[href^="https://www.amazon.co.uk/dp/"]').first();
      const href = await amazon.getAttribute("href");
      await amazon.click();
      await page.waitForURL(href!);
    });
  });
}

test("former programme URLs redirect", async ({ page }) => {
  await page.goto("/en/research/programmes/xenophysics");
  await expect(page).toHaveURL(/\/en\/research\/programmes\/total-observation-ziran$/);
});
