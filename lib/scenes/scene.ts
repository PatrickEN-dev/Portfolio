export type Box = { left: number; right: number; top: number; bottom: number };

/** Where a card is, in pixels from its middle. */
export type Place = {
  /** Width of the screen. */
  width: number;
  /** How far up and down the miniatures may go. */
  top: number;
  bottom: number;
  /** The edges of the card. */
  over: number;
  under: number;
  window: Box;
  text: Box;
  /** On a phone the text is under the window. */
  stacked: boolean;
  /** Size of the miniatures, 1 on a 1440 × 900 screen. */
  size: number;
  /** Turns a height on the screen into a depth on the table. */
  depth: (pixels: number) => number;
};

/** A pure function of time and place: it puts solids and keeps nothing. */
export type Scene = {
  /** How steeply the table is seen, in radians. */
  tilt: number;
  /** The second that shows best what the project is: where the scene starts, and where it stays when nothing may move. */
  pose: number;
  build: (seconds: number, place: Place) => void;
};
