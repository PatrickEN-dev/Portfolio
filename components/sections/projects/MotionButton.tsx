import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

type Props = {
  playing: boolean;
  labels: { play: string; pause: string };
  onToggle: () => void;
  className?: string;
};

export default function MotionButton({ playing, labels, onToggle, className }: Props) {
  const Icon = playing ? Pause : Play;

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={playing ? labels.pause : labels.play}
      className={cn(
        "touch-target absolute bottom-0 right-0 flex items-end justify-end p-1.5 md:p-2.5 rounded-full transition-opacity duration-300 ease-apple",
        playing && "[@media(hover:hover)]:opacity-0 group-hover/window:opacity-100 focus-visible:opacity-100",
        className,
      )}
    >
      <span className="flex h-7 w-7 md:h-9 md:w-9 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm">
        <Icon className={cn("h-3 w-3 md:h-4 md:w-4", !playing && "translate-x-px")} strokeWidth={1.8} />
      </span>
    </button>
  );
}
