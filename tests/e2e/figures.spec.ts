import { expect, test, type Page } from "@playwright/test";
import { frames } from "@/lib/figures/frames";
import en from "@/messages/en.json";
import pt from "@/messages/pt.json";

test.use({ locale: "pt-BR" });

const figure = (page: Page, name: keyof typeof frames) => page.getByRole("img", { name: pt.figures[name].label, includeHidden: true });
const pause = (page: Page) => page.getByRole("button", { name: pt.ui.pauseFigures });
const drawings = (page: Page, name: keyof typeof frames) => figure(page, name).evaluate((canvas) => Number(canvas.dataset.drawings ?? 0));

/** Test browsers draw on the processor, which the site refuses. This hides it, and counts the pictures instead of drawing them. */
const pretendGraphicsCard = (page: Page) =>
  page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype;
    const getExtension = gl.getExtension;
    gl.getExtension = function (name: string) {
      return name === "WEBGL_debug_renderer_info" ? null : getExtension.call(this, name);
    };
    gl.drawElements = gl.drawElementsInstanced = gl.drawArraysInstanced = gl.drawArrays = gl.generateMipmap = () => {};
    const { drawImage } = CanvasRenderingContext2D.prototype;
    CanvasRenderingContext2D.prototype.drawImage = function (...picture: unknown[]) {
      const { dataset } = this.canvas;
      dataset.drawings = String(Number(dataset.drawings ?? 0) + 1);
      Reflect.apply(drawImage, this, picture);
    };
  });

async function isMoving(page: Page, name: keyof typeof frames) {
  const before = await drawings(page, name);
  await page.waitForTimeout(300);
  return (await drawings(page, name)) > before;
}

test("without a graphics card the page closes the places of the figures", async ({ page }) => {
  await page.goto("/");
  await figure(page, "paytheory").scrollIntoViewIfNeeded();
  await expect(page.locator("html")).toHaveAttribute("data-figures", "off");
  for (const canvas of await page.locator("canvas[role=img]").all()) await expect(canvas).toBeHidden();
  await expect(pause(page)).toBeHidden();

  await page.getByRole("button", { name: "EN", exact: true }).click();
  await expect(page).toHaveURL(/\/en$/);
  await page.getByRole("img", { name: en.figures.layers.label, includeHidden: true }).scrollIntoViewIfNeeded({ timeout: 1000 }).catch(() => {});
  await expect(page.locator("html")).toHaveAttribute("data-figures", "off");
});

test("a figure moves while it is on the screen, and its button stops it", async ({ page }) => {
  await pretendGraphicsCard(page);
  await page.goto("/");
  await expect(pause(page)).toBeHidden();

  await figure(page, "paytheory").scrollIntoViewIfNeeded();
  await expect.poll(() => isMoving(page, "paytheory")).toBe(true);
  expect(await drawings(page, "layers")).toBe(0);

  await pause(page).click();
  await expect.poll(() => isMoving(page, "paytheory")).toBe(false);
  await page.getByRole("button", { name: pt.ui.playFigures }).click();
  await expect.poll(() => isMoving(page, "paytheory")).toBe(true);

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(pause(page)).toBeHidden();
  await expect.poll(() => isMoving(page, "paytheory")).toBe(false);
});

test("a figure waits until a good part of it can be seen", async ({ page }) => {
  await pretendGraphicsCard(page);
  await page.goto("/");
  const show = (part: number) =>
    figure(page, "sttart").evaluate((canvas, shown) => {
      const { top, height } = canvas.getBoundingClientRect();
      window.scrollBy({ top: top - window.innerHeight + height * shown, behavior: "instant" });
    }, part);
  await show(0.25);
  await expect.poll(() => drawings(page, "sttart")).toBeGreaterThan(0);
  // It may be drawn again while the page settles. A story that had started would go on for longer than this.
  await expect.poll(() => isMoving(page, "sttart"), { timeout: 4000 }).toBe(false);
  await show(0.8);
  await expect.poll(() => isMoving(page, "sttart")).toBe(true);
});

test("a figure tells its story once, rests, and its button leaves", async ({ page }) => {
  await pretendGraphicsCard(page);
  await page.goto("/");
  await figure(page, "sttart").scrollIntoViewIfNeeded();
  await expect.poll(() => isMoving(page, "sttart")).toBe(true);
  await expect.poll(() => isMoving(page, "sttart"), { timeout: 20_000 }).toBe(false);
  await expect(pause(page)).toBeHidden();
});

test("with reduced motion each figure is one still picture", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await pretendGraphicsCard(page);
  await page.goto("/");
  await figure(page, "paytheory").scrollIntoViewIfNeeded();
  await expect.poll(() => drawings(page, "paytheory")).toBeGreaterThan(0);
  await expect.poll(() => isMoving(page, "paytheory")).toBe(false);
  await expect(pause(page)).toBeHidden();
});

test("a busy page, which gets its notices all at once, still brings the figures", async ({ page }) => {
  await pretendGraphicsCard(page);
  await page.addInitScript(() => {
    const Observer = window.IntersectionObserver;
    window.IntersectionObserver = class extends Observer {
      constructor(notify: IntersectionObserverCallback, options?: IntersectionObserverInit) {
        let waiting: IntersectionObserverEntry[] = [];
        super((entries, observer) => {
          if (!waiting.length) {
            setTimeout(() => {
              const all = waiting;
              waiting = [];
              notify(all, observer);
            }, 1500);
          }
          waiting.push(...entries);
        }, options);
      }
    };
  });
  await page.goto("/");
  await figure(page, "sttart").scrollIntoViewIfNeeded();
  await expect.poll(() => drawings(page, "sttart"), { timeout: 15_000 }).toBeGreaterThan(0);
});
