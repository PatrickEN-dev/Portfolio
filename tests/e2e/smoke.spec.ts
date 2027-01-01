import { expect, test } from "@playwright/test";
import { getCvHref, projects } from "@/lib/data";
import type { AppLocale } from "@/i18n/routing";
import en from "@/messages/en.json";
import es from "@/messages/es.json";
import pt from "@/messages/pt.json";

const pages: { locale: AppLocale; browserLocale: string; url: string; copy: typeof pt }[] = [
  { locale: "pt", browserLocale: "pt-BR", url: "/", copy: pt },
  { locale: "en", browserLocale: "en-US", url: "/en", copy: en },
  { locale: "es", browserLocale: "es-MX", url: "/es", copy: es },
];

for (const { locale, browserLocale, url, copy } of pages) {
  test.describe(locale, () => {
    test.use({ locale: browserLocale });

    test("the root address opens in the visitor's language", async ({ page }) => {
      await page.goto("/");
      await expect(page).toHaveURL(url);
    });

    test("loads with its own language, headline and no browser errors", async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => message.type() === "error" && errors.push(message.text()));

      const response = await page.goto(url, { waitUntil: "networkidle" });

      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page).toHaveTitle(copy.metadata.title);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(copy.hero.h1Line1);
      expect(errors).toEqual([]);
    });

    test("CV link downloads the PDF for this language", async ({ page, request }) => {
      await page.goto(url);
      const href = await page.getByRole("link", { name: copy.ui.downloadCV }).first().getAttribute("href");
      expect(href).toBe(getCvHref(locale));

      const file = await request.get(href ?? "");
      expect(file.status()).toBe(200);
      expect(file.headers()["content-type"]).toContain("application/pdf");
    });

    test("each project shows its status and only the links it has", async ({ page }) => {
      await page.goto(url);
      for (const project of projects) {
        const card = page.getByRole("article").filter({ has: page.getByRole("heading", { name: project.name, exact: true }) });
        const status = [copy.projects.status[project.statusKey], project.year].filter(Boolean).join(", ");
        await expect(card.getByText(status, { exact: true })).toHaveCount(1);
        await expect(card.getByRole("link", { name: copy.ui.viewProject })).toHaveCount(project.liveHref ? 1 : 0);
        await expect(card.getByRole("link", { name: copy.ui.repository })).toHaveCount(project.repoHref ? 1 : 0);
      }
    });

    test("share image renders", async ({ page, request }) => {
      await page.goto(url);
      const image = await page.locator('meta[property="og:image"]').first().getAttribute("content");
      const { pathname, search } = new URL(image ?? "");
      const response = await request.get(pathname + search);
      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toBe("image/png");
    });
  });
}
