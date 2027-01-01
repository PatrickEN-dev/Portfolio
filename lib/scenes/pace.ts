const CHECK_MS = 1500;
const SLOW_FRAME_MS = 21;
const HOPELESS_FRAME_MS = 60;
const LOWEST_PIXEL_RATIO = 0.75;

/**
 * Half the pixels when frames are slow. If that changes nothing the limit is elsewhere, such as a battery saver, and they
 * come back for good. Returns false when this machine cannot draw the scene at all.
 */
export function watchPace(view: { pixelRatio: number }) {
  let times: number[] = [];
  let total = 0;
  let slow = 0;
  let sharp = 0;
  let isSettled = false;
  return (passed: number): boolean => {
    if (isSettled) return true;
    times.push(passed);
    total += passed;
    if (total < CHECK_MS) return true;
    const median = times.sort((a, b) => a - b)[times.length >> 1] ?? 0;
    times = [];
    total = 0;
    if (median > HOPELESS_FRAME_MS) {
      if (view.pixelRatio <= LOWEST_PIXEL_RATIO) return false;
      view.pixelRatio = LOWEST_PIXEL_RATIO;
    } else if (slow && median > slow * 0.85) {
      view.pixelRatio = sharp;
      isSettled = true;
    } else if (median > SLOW_FRAME_MS && view.pixelRatio > LOWEST_PIXEL_RATIO) {
      slow = median;
      sharp = view.pixelRatio;
      view.pixelRatio = Math.max(LOWEST_PIXEL_RATIO, sharp * 0.7);
    } else {
      slow = 0;
    }
    return true;
  };
}
