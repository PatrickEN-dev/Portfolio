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

test("without a graphics card the plain wall stays, with no button for a scene", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/", { waitUntil: "networkidle" });
  await putOnScreen(page, '[data-project="adv-ia"]');
  await expect(root(page)).toHaveAttribute("data-area", "adv-ia");
  await expect(page.locator("#projetos canvas")).toHaveCSS("opacity", "0");
  await expect(page.locator('[data-project="adv-ia"]').getByRole("button")).toHaveCount(0);
});

test.describe("with a scene", () => {
  test.skip(({ isMobile }) => isMobile, "the same code, with more pixels to copy");
  test.use({ viewport: { width: 800, height: 500 } });

  test("it follows the size of the window and stops with the motion", async ({ page }) => {
    // Test browsers draw on the processor, which the site refuses. This hides it, and counts the drawing instead of doing it.
    await page.addInitScript(() => {
      const gl = WebGL2RenderingContext.prototype;
      const getExtension = gl.getExtension;
      gl.getExtension = function (name: string) {
        return name === "WEBGL_debug_renderer_info" ? null : getExtension.call(this, name);
      };
      gl.generateMipmap = () => {};
      gl.drawArraysInstanced = () => {
        const { dataset } = document.documentElement;
        dataset.draws = String(Number(dataset.draws ?? 0) + 1);
      };
    });
    const draws = async () => Number(await root(page).getAttribute("data-draws"));
    const isDrawing = async () => {
      const before = await draws();
      await page.waitForTimeout(300);
      return (await draws()) > before;
    };

    await page.goto("/");
    await putOnScreen(page, '[data-project="adv-ia"]');
    await expect(page.locator("#projetos")).toHaveAttribute("data-stage", "");
    await expect.poll(isDrawing).toBe(true);

    await page.setViewportSize({ width: 800, height: 400 });
    await expect
      .poll(() =>
        page.locator("#projetos canvas").evaluate((element: HTMLCanvasElement) => {
          const box = element.getBoundingClientRect();
          return Math.abs(element.width / element.height - box.width / box.height);
        }),
      )
      .toBeLessThan(0.02);

    const card = page.locator('[data-project="adv-ia"]');
    await card.getByRole("button", { name: pt.ui.pauseScene }).click();
    await expect.poll(isDrawing).toBe(false);
    await card.getByRole("button", { name: pt.ui.playScene }).click();
    await expect.poll(isDrawing).toBe(true);
  });
});
