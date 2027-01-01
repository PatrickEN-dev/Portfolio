import { expect, test } from "@playwright/test";

const openings = [
  { browser: "pt-BR,pt;q=0.9,en;q=0.8", opens: "/" },
  { browser: "pt-PT,pt;q=0.9,en;q=0.8", opens: "/" },
  { browser: "en-US,en;q=0.9,pt;q=0.8", opens: "/en" },
  { browser: "es-MX,es;q=0.9,en;q=0.8", opens: "/es" },
  { browser: "fr-FR,fr;q=0.9", opens: "/en" },
  { browser: "ja", opens: "/en" },
  { browser: "fr-FR,fr;q=0.9,pt;q=0.8", opens: "/" },
  { browser: "", opens: "/" },
  { browser: "*", opens: "/" },
  { browser: "pt-BR", chosen: "en", opens: "/en" },
  { browser: "en-US", chosen: "pt", opens: "/" },
  { browser: "fr-FR", chosen: "es", opens: "/es" },
  { browser: "pt-BR", chosen: "xx", opens: "/" },
];

for (const { browser, chosen, opens } of openings) {
  test(`a browser in "${browser}"${chosen ? ` with "${chosen}" chosen` : ""} opens ${opens}`, async ({ request }) => {
    const headers = { "accept-language": browser, ...(chosen && { cookie: `NEXT_LOCALE=${chosen}` }) };
    const answer = await request.get("/", { headers, maxRedirects: 0 });
    expect(answer.status()).toBe(opens === "/" ? 200 : 307);
    expect(new URL(answer.headers()["location"] ?? "/", "http://site").pathname).toBe(opens);
  });
}

for (const { browserLocale, home, button, chosenHome } of [
  { browserLocale: "pt-BR", home: "/", button: "EN", chosenHome: "/en" },
  { browserLocale: "en-US", home: "/en", button: "PT", chosenHome: "/" },
]) {
  test.describe(`a visitor in ${browserLocale}`, () => {
    test.use({ locale: browserLocale });

    test("finds the chosen language again in the next visits", async ({ page, context }) => {
      await page.goto("/", { waitUntil: "networkidle" });
      await expect(page).toHaveURL(home);
      await page.getByRole("button", { name: button, exact: true }).click();
      await expect(page).toHaveURL(chosenHome);

      const [cookie] = await context.cookies();
      const daysKept = ((cookie?.expires ?? 0) - Date.now() / 1000) / 86_400;
      expect(daysKept).toBeGreaterThan(364);

      await page.goto("/");
      await expect(page).toHaveURL(chosenHome);
    });

    test("keeps the language of the browser after opening a link in another one", async ({ page }) => {
      await page.goto("/es");
      await expect(page.locator("html")).toHaveAttribute("lang", "es");
      await page.goto("/");
      await expect(page).toHaveURL(home);
    });
  });
}
