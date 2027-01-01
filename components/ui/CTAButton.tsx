import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "link";

type Props = Omit<ComponentPropsWithoutRef<"a">, "children"> & {
  href: string;
  variant?: Variant;
  external?: boolean;
  children: ReactNode;
  className?: string;
};

const VARIANT_CLASSES: Record<Variant, string> = {
  primary: "justify-center rounded-md px-5 py-3 font-semibold bg-sun text-[#12213A] hover:bg-ink hover:text-ground",
  link: "font-semibold text-ink underline decoration-2 underline-offset-[0.35em] decoration-sun hover:decoration-ink",
};

export default function CTAButton({ href, variant = "primary", external, children, className, ...rest }: Props) {
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className={cn(
        "touch-target inline-flex items-center text-base transition-[color,background-color,text-decoration-color] duration-200 ease-apple",
        VARIANT_CLASSES[variant],
        className,
      )}
      {...rest}
    >
      {children}
    </a>
  );
}
