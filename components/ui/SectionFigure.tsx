import { getTranslations } from "next-intl/server";
import FigureCanvas from "@/components/ui/FigureCanvas";
import type { FigureCopy } from "@/lib/figures/figure";
import type { FigureName } from "@/lib/figures/frames";

/** A 3D figure that tells what the text beside it says. */
export default async function SectionFigure<Name extends FigureName>({ name, className }: { name: Name; className?: string }) {
  const t = await getTranslations("figures");

  return <FigureCanvas name={name} copy={t.raw(name) as FigureCopy<Name>} className={className} />;
}
