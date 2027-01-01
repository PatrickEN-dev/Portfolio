import type { CSSProperties } from "react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { plates, type PlateName } from "@/lib/plates";
import { cn } from "@/lib/utils";
import Film from "./Film";

type Props = {
  name: PlateName;
  sizes: string;
  className?: string;
  /** Classes of the picture itself: its proportion on each screen, where it is not the one of the film. */
  frame?: string;
  /** From side to side of the screen, or from the column to its right side: the caption and the button stay in the column. */
  reach?: "screen" | "right";
  /** Without a caption the scene is a background, and the button stays over it. */
  captioned?: boolean;
  /** `large` for the one caption that tells why there is a railway here. */
  note?: "small" | "large";
};

/** A filmed scene that says the same as the text beside it, with the caption that names it right under the picture. */
export default async function Plate({ name, sizes, className, frame, reach, captioned = true, note = "small" }: Props) {
  const t = await getTranslations(`plates.${name}`);
  const tUi = await getTranslations("ui");
  const { loops, width, height } = plates[name];

  return (
    <figure className={cn("group/window min-w-0", className)}>
      <div
        className={cn("relative bg-band", frame ?? "aspect-[var(--shape)]")}
        style={{ "--shape": `${width} / ${height}` } as CSSProperties}
      >
        <Image src={`/plates/${name}.webp`} alt={t("alt")} fill sizes={sizes} quality={80} loading="lazy" className="object-cover" />
        <Film
          film={`/plates/${name}`}
          loop={loops}
          smallWidth={height > width ? 640 : 960}
          labels={{ play: tUi("playFilm"), pause: tUi("pauseFilm") }}
          button={captioned ? "below" : "over"}
          buttonClassName={cn(
            reach && (captioned ? "right-6 md:right-[max(3rem,calc(50vw-37rem))]" : "md:right-[max(2.5rem,calc(50vw-37.5rem))]"),
          )}
        />
      </div>
      {captioned && (
        <figcaption className={cn("pt-3", reach === "screen" && "column", reach === "right" && "max-md:px-6")}>
          <p className={cn("mr-10 text-pretty", note === "large" ? "max-w-[54ch] text-body-lg" : "max-w-[72ch] text-[0.95rem] text-ink-muted", "leading-snug")}>
            {t("caption")}
          </p>
        </figcaption>
      )}
    </figure>
  );
}
