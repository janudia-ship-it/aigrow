import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] dark:focus-visible:ring-[var(--color-accent-mint)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--background)] disabled:pointer-events-none disabled:opacity-50 select-none",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-teal-medium)] dark:bg-[var(--color-accent-mint)] dark:text-[#001A1A] dark:hover:bg-[#00CFA3] shadow-[var(--shadow-button)] active:opacity-90",
        outline:
          "border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--surface-muted)]",
        secondary:
          "bg-[var(--color-fertigating-bg-light)] dark:bg-[var(--color-fertigating-bg-dark)] text-[var(--color-primary)] dark:text-[var(--color-accent-mint)] hover:bg-[var(--color-fertigating-pulse-light)] dark:hover:bg-[#163834] border border-[var(--color-fertigating-border-light)] dark:border-[var(--color-fertigating-border-dark)]",
        ghost:
          "text-[var(--text-secondary)] hover:bg-[var(--color-fertigating-bg-light)] dark:hover:bg-[var(--color-fertigating-bg-dark)]",
        link:
          "text-[var(--color-link)] dark:text-[var(--color-accent-mint)] underline-offset-4 hover:underline hover:text-[var(--color-primary-teal-medium)] dark:hover:text-[#6ee7b7] p-0 h-auto",
        danger:
          "bg-[var(--color-danger)] text-white hover:bg-[var(--color-danger-dark)]",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 px-3 text-xs",
        lg: "h-11 px-6 text-sm",
        icon: "h-9 w-9 p-0",
      },
      shape: {
        pill: "rounded-full",
        rounded: "rounded-xl",
        default: "rounded-lg",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
      shape: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
    asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, shape, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, shape, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };

