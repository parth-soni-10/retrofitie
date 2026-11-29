import Link from "next/link";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/**
 * Square, mono-labelled, and filled by a sweep from the bottom edge rather than
 * a colour fade. The sweep is the motion verb of the whole site: things seal.
 */
export const buttonVariants = cva(
  "relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-none font-mono text-xs uppercase tracking-[0.12em] transition-colors duration-300 disabled:pointer-events-none disabled:opacity-40",
  {
    variants: {
      variant: {
        primary:
          "bg-heat text-ground before:absolute before:inset-0 before:z-0 before:translate-y-full before:bg-ink before:content-[''] before:transition-transform before:duration-[420ms] before:ease-[cubic-bezier(0.2,0.8,0.2,1)] hover:before:translate-y-0",
        secondary:
          "border border-line text-ink before:absolute before:inset-0 before:z-0 before:translate-y-full before:bg-heat before:content-[''] before:transition-transform before:duration-[420ms] before:ease-[cubic-bezier(0.2,0.8,0.2,1)] hover:border-heat hover:text-ground hover:before:translate-y-0",
      },
      size: {
        sm: "h-9 px-4",
        md: "h-11 px-6",
        lg: "h-13 px-7",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants>;

/** Form actions (continue, back, finish) are buttons, not links. */
export function Button({
  className,
  variant,
  size,
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    >
      <span className="relative z-10 inline-flex items-center gap-2">
        {children}
      </span>
    </button>
  );
}

type ButtonLinkProps = ComponentProps<typeof Link> &
  VariantProps<typeof buttonVariants>;

export function ButtonLink({
  className,
  variant,
  size,
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <Link className={cn(buttonVariants({ variant, size }), className)} {...props}>
      <span className="relative z-10 inline-flex items-center gap-2">
        {children}
      </span>
    </Link>
  );
}
