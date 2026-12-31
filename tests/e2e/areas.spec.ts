import { expect, test, type Page } from "@playwright/test";
import { projects } from "@/lib/data";
import pt from "@/messages/pt.json";

test.use({ locale: "pt-BR" });

const root = (page: Page) => page.locator("html");

async function putOnScreen(page: Page, selector: string) {
  // The sections get their real height when they come near, so the first jump may land a little off.
  await expect
    .poll(() =>
      page.locator(selector).evaluate((element) => {
        const missing = element.getBoundingClientRect().top - window.innerHeight * 0.2;
        window.scrollTo({ top: window.scrollY + missing, behavior: "instant" });
        return Math.abs(missing);
      }),
    )
    .toBeLessThan(40);
}

test("every project brings its own area, and the page gets its colours back", async ({ page }) => {
  await page.goto("/");
  await expect(root(page)).not.toHaveAttribute("data-area", /./);

  for (const { slug } of projects) {
    await putOnScreen(page, `[data-project="${slug}"]`);
    await expect(root(page)).toHaveAttribute("data-wall", slug);
    await expect(root(page)).toHaveAttribute("data-area", slug);
  }

  await putOnScreen(page, "#projetos + section");
  await expect(root(page)).not.toHaveAttribute("data-wall", /./);
  await expect(root(page)).not.toHaveAttribute("data-area", /./);
});

test("the text and the fixed controls take the colours of the area", async ({ page }) => {
  await page.goto("/");
  const colourOf = (selector: string) => page.locator(selector).evaluate((element) => getComputedStyle(element).color);
  const heading = '[data-project="fleet-ops"] h3';
  const onPaper = await colourOf(heading);

  await putOnScreen(page, '[data-project="fleet-ops"]');
  await expect.poll(() => colourOf(heading)).not.toBe(onPaper);
  await expect.poll(() => colourOf("button.area.fixed >> nth=0")).toBe(await colourOf(heading));
});

test("the scene follows the size of the window and stops with the motion", async ({ page }) => {
  await page.goto("/");
  await putOnScreen(page, '[data-project="adv-ia"]');
  const canvas = page.locator("#projetos canvas");
  const hasScene = await page.evaluate(() => !!document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true }));
  test.skip(!hasScene, "this browser has no WebGL2");
  await expect(page.locator("#projetos")).toHaveAttribute("data-stage", "");

  const { width, height } = page.viewportSize()!;
  await page.setViewportSize({ width, height: height - 200 });
  await expect
    .poll(() =>
      canvas.evaluate((element: HTMLCanvasElement) => {
        const { width: boxWidth, height: boxHeight } = element.getBoundingClientRect();
        return Math.abs(element.width / element.height - boxWidth / boxHeight);
      }),
    )
    .toBeLessThan(0.01);

  const card = page.locator('[data-project="adv-ia"]');
  await card.getByRole("button", { name: pt.ui.pauseScene }).click();
  await expect(card.getByRole("button", { name: pt.ui.playScene })).toBeVisible();
});
