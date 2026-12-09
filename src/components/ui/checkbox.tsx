"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CheckboxProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  label?: React.ReactNode;
}

const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, checked, onCheckedChange, onChange, label, id, ...props }, ref) => {
    const generatedId = React.useId();
    const checkboxId = id || generatedId;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      onChange?.(e);
      onCheckedChange?.(e.target.checked);
    };

    return (
      <label
        htmlFor={checkboxId}
        className="inline-flex items-center gap-2.5 select-none cursor-pointer group min-h-[36px]"
      >
        <input
          type="checkbox"
          id={checkboxId}
          ref={ref}
          checked={checked}
          onChange={handleChange}
          className="peer sr-only"
          {...props}
        />
        <span
          className={cn(
            "h-4 w-4 shrink-0 rounded border border-[var(--border)] bg-[var(--surface)] transition-all duration-150 flex items-center justify-center shadow-xs",
            "peer-checked:bg-[var(--color-primary)] peer-checked:border-[var(--color-primary)] dark:peer-checked:bg-[var(--color-accent-mint)] dark:peer-checked:border-[var(--color-accent-mint)] peer-checked:text-white dark:peer-checked:text-[#001A1A] text-transparent",
            "peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--color-primary)] dark:peer-focus-visible:ring-[var(--color-accent-mint)] peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[var(--background)]",
            className
          )}
        >
          <Check className="h-3 w-3 stroke-[3]" />
        </span>
        {label && (
          <span className="text-xs sm:text-sm font-medium text-[var(--foreground)]">
            {label}
          </span>
        )}
      </label>
    );
  }
);
Checkbox.displayName = "Checkbox";

export { Checkbox };
