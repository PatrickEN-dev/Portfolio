import { expect, test, type Page } from "@playwright/test";
import { projects } from "@/lib/data";
import pt from "@/messages/pt.json";

const project = projects.find((p) => p.slug === "cimbre")!;

async function openFilm(page: Page) {
  const downloads: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/films/")) downloads.push(new URL(request.url()).pathname);
  });
  await page.goto("/", { waitUntil: "networkidle" });
  expect(downloads).toEqual([]);

  const card = page.getByRole("article").filter({ has: page.getByRole("heading", { name: project.name, exact: true }) });
  const film = card.locator("video");
  return {
    film,
    downloads,
    time: () => film.evaluate((video: HTMLVideoElement) => video.currentTime),
    play: card.getByRole("button", { name: pt.ui.playFilm }),
    pause: card.getByRole("button", { name: pt.ui.pauseFilm }),
    // The card slides in, and the sections get their real height only when they come near.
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

test("a project film starts on the screen and obeys its button", async ({ page, isMobile }) => {
  const { film, time, downloads, play, pause, show } = await openFilm(page);
  await show();
  await expect.poll(time).toBeGreaterThan(0.3);
  expect(downloads).toContain(isMobile ? "/films/cimbre-small.webm" : "/films/cimbre.webm");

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
});

test("a film that cannot load leaves the picture in its place", async ({ page }) => {
  await page.route("**/films/**", (route) => route.abort());
  const { film } = await openFilm(page);
  const picture = page.getByAltText(`Screenshot ${project.name}`);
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
});
