import { expect, test, type Locator, type Page } from "@playwright/test";
import { projects } from "@/lib/data";
import pt from "@/messages/pt.json";

const project = projects.find((p) => p.slug === "cimbre")!;

async function openFilm(page: Page) {
  const downloads: string[] = [];
  page.on("request", (request) => {
    if (/\/(films|plates)\/.*\.(webm|mp4)$/.test(request.url())) downloads.push(new URL(request.url()).pathname);
  });
  await page.goto("/", { waitUntil: "networkidle" });
  expect(downloads).toEqual([]);

  const card = page.getByRole("article").filter({ has: page.getByRole("heading", { name: project.name, exact: true }) });
  const frame = card.locator("div", { has: page.getByAltText(pt.projects.items.cimbre.film) }).last();
  const film = frame.locator("video");
  return {
    film,
    downloads,
    time: () => film.evaluate((video: HTMLVideoElement) => video.currentTime),
    play: frame.getByRole("button", { name: pt.ui.playFilm }),
    pause: frame.getByRole("button", { name: pt.ui.pauseFilm }),
    // The sections get their real height only when they come near.
    show: async () => {
      let restedAt: number | undefined;
      await expect
        .poll(async () => {
          await film.scrollIntoViewIfNeeded();
          const box = await film.boundingBox();
          if (!box) return false;
          const isAtRest = box.x === restedAt;
          restedAt = box.x;
          return isAtRest && box.y >= 0 && box.y + box.height <= page.viewportSize()!.height;
        })
        .toBe(true);
    },
  };
}

/** The strictest browser: play() has to run while the click is being handled. */
const playOnlyInsideTheTap = (page: Page) =>
  page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    let isInside = false;
    window.addEventListener(
      "click",
      () => {
        isInside = true;
        setTimeout(() => (isInside = false));
      },
      { capture: true },
    );
    HTMLMediaElement.prototype.play = function () {
      return isInside ? play.call(this) : Promise.reject(new DOMException("refused", "NotAllowedError"));
    };
  });

test.use({ locale: "pt-BR" });

const sceneOf = (page: Page, name: keyof typeof pt.plates) => page.locator("figure", { has: page.getByAltText(pt.plates[name].alt) });
const isPaused = (film: Locator) => film.evaluate((video: HTMLVideoElement) => video.paused);

test("a project film starts on the screen and obeys its button", async ({ page }) => {
  const { film, time, downloads, play, pause, show } = await openFilm(page);
  await show();
  await expect.poll(time).toBeGreaterThan(0.3);
  expect(downloads).toContain("/films/cimbre-small.webm");

  await film.hover();
  await pause.click();
  await expect(play).toBeVisible();
  const stoppedAt = await time();
  await page.waitForTimeout(400);
  expect(await time()).toBe(stoppedAt);
});

test("a browser that refuses to play alone still plays on the button", async ({ page }) => {
  await playOnlyInsideTheTap(page);
  const { time, play, show } = await openFilm(page);
  await show();
  await play.click();
  await expect.poll(time).toBeGreaterThan(0.3);
});

test("a visitor who saves data downloads a film only on request", async ({ page }) => {
  await playOnlyInsideTheTap(page);
  await page.addInitScript(() => Object.defineProperty(navigator, "connection", { value: { saveData: true } }));
  const { time, downloads, play, show } = await openFilm(page);
  await show();
  await page.waitForTimeout(600);
  expect(downloads).toEqual([]);

  await play.click();
  await expect.poll(time).toBeGreaterThan(0.3);
  await page.mouse.wheel(0, 2500);
  await page.waitForTimeout(1200);
  expect(downloads.filter((path) => !path.includes("cimbre"))).toEqual([]);
});

test("a film that cannot load leaves the picture in its place", async ({ page }) => {
  await page.route("**/films/**", (route) => route.abort());
  const { film } = await openFilm(page);
  const picture = page.getByAltText(pt.projects.items.cimbre.film);
  await picture.scrollIntoViewIfNeeded();
  await expect(film).toHaveCount(0);
  await expect(picture).toBeVisible();
});

test.describe("with less motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("a film waits for the visitor", async ({ page }) => {
    const { time, downloads, play, show } = await openFilm(page);
    await show();
    await page.waitForTimeout(600);
    expect(downloads).toEqual([]);

    await play.click();
    await expect.poll(time).toBeGreaterThan(0.3);
  });

  test("the button of one film pauses the others", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 1700 });
    await page.goto("/", { waitUntil: "networkidle" });
    const first = sceneOf(page, "turntable");
    const second = sceneOf(page, "buffers");
    await first.scrollIntoViewIfNeeded();
    for (const scene of [first, second]) {
      await scene.getByRole("button", { name: pt.ui.playFilm }).click();
      await expect.poll(() => isPaused(scene.locator("video"))).toBe(false);
    }

    await second.hover();
    await second.getByRole("button", { name: pt.ui.pauseFilm }).click();
    await expect.poll(() => isPaused(first.locator("video"))).toBe(true);
  });
});

test("a scene that tells its story once rests on the last frame until its button is used", async ({ page, isMobile }) => {
  const downloads: string[] = [];
  page.on("request", (request) => downloads.push(new URL(request.url()).pathname));
  await page.goto("/", { waitUntil: "networkidle" });
  const scene = sceneOf(page, "signals");
  const film = scene.locator("video");
  const hasEnded = () => film.evaluate((video: HTMLVideoElement) => video.ended);
  await scene.scrollIntoViewIfNeeded();
  await expect.poll(() => film.evaluate((video: HTMLVideoElement) => video.currentTime)).toBeGreaterThan(0.2);
  expect(downloads).toContain(isMobile ? "/plates/signals-small.webm" : "/plates/signals.webm");

  await film.evaluate((video: HTMLVideoElement) => (video.currentTime = video.duration - 0.2));
  await expect.poll(hasEnded).toBe(true);

  await page.evaluate(() => window.scrollBy(0, 2000));
  await page.waitForTimeout(700);
  await scene.scrollIntoViewIfNeeded();
  await page.waitForTimeout(700);
  expect(await hasEnded()).toBe(true);

  await scene.getByRole("button", { name: pt.ui.playFilm }).click();
  await expect.poll(hasEnded).toBe(false);
});
