import type { ReactNode } from "react";
import type { PlateName } from "@/lib/plates";
import { cn } from "@/lib/utils";
import Plate from "./Plate";

type Props = {
  name: PlateName;
  /** The side of the scene. */
  side: "left" | "right";
  sizes: string;
  frame?: string;
  /** The two columns. */
  className: string;
  heading: ReactNode;
  children: ReactNode;
};

/** A scene beside its text. On a phone: heading, scene and text. */
export default function PlateBeside({ name, side, sizes, frame, className, heading, children }: Props) {
  const [scene, words] = side === "left" ? ["md:col-start-1", "md:col-start-2"] : ["md:col-start-2", "md:col-start-1"];

  return (
    <div className={cn("grid gap-x-14 md:grid-rows-[auto_1fr]", className)}>
      <div className={cn("min-w-0 md:row-start-1", words)}>{heading}</div>
      <Plate name={name} sizes={sizes} frame={frame} className={cn("mt-6 self-start md:row-span-2 md:row-start-1 md:mt-0", scene)} />
      <div className={cn("mt-7 min-w-0 md:row-start-2 md:mt-6", words)}>{children}</div>
    </div>
  );
}
