import { forwardRef } from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * One primary (spine) action per view, for the thing the page is for. Sentence case, verb first.
 * Missoi HMS sizing: 36px controls (32px small) on desktop; 44px touch targets on phones.
 */
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-s-2 whitespace-nowrap rounded-md border text-label font-medium transition-[background-color,border-color,filter] duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "border-spine bg-spine text-on-spine shadow-sm hover:brightness-110",
        secondary: "border-line bg-surface-raised text-ink shadow-sm hover:bg-surface-sunken",
        quiet: "border-transparent bg-transparent text-spine-text hover:bg-spine-soft",
        danger: "border-danger bg-transparent text-danger shadow-sm hover:bg-surface-sunken",
      },
      size: {
        // 36px controls on desktop (as in Missoi HMS), 44px touch targets on phones
        md: "h-11 px-s-4 md:h-9",
        sm: "h-9 px-s-3 text-caption md:h-8",
        icon: "h-11 w-11 p-0 md:h-9 md:w-9",
      },
    },
    compoundVariants: [{ variant: "quiet", size: "md", className: "px-s-3 shadow-none" }],
    defaultVariants: { variant: "secondary", size: "md" },
  }
);

export const Button = forwardRef(({ className, variant, size, asChild = false, type = "button", ...props }, ref) => {
  const Comp = asChild ? Slot : "button";
  return <Comp ref={ref} type={asChild ? undefined : type} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
});
Button.displayName = "Button";

export { buttonVariants };
