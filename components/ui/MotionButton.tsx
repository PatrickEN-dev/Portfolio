import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  playing: boolean;
  labels: { play: string; pause: string };
  onToggle: () => void;
  /** `below` stands on the line under the picture, `over` on a picture that is a background. */
  place: "below" | "over";
  className?: string;
};

export default function MotionButton({ playing, labels, onToggle, place, className }: Props) {
  const Icon = playing ? Pause : Play;

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={playing ? labels.pause : labels.play}
      className={cn(
        "touch-target absolute right-0 flex justify-end transition-[opacity,color] duration-300 ease-apple",
        place === "below" ? "top-full items-start pt-3.5 text-ink-muted hover:text-ink" : "bottom-0 items-end p-1.5 text-white md:p-2.5",
        playing && "[@media(hover:hover)]:opacity-0 group-hover/window:opacity-100 focus-visible:opacity-100",
        className,
      )}
    >
      <span className={cn(place === "over" && "flex h-7 w-7 items-center justify-center rounded-md bg-black/60 md:h-9 md:w-9")}>
        <Icon aria-hidden className={cn("h-4 w-4", place === "over" && !playing && "translate-x-px")} strokeWidth={1.8} />
      </span>
    </button>
  );
}
