"use client";

import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  maxWidthClass?: string;
  disableClose?: boolean;
}

/**
 * Accessible, viewport-safe modal dialog primitive with Escape handling,
 * focus restoration, and responsive scrollable content.
 */
export function Modal({
  isOpen,
  onClose,
  title,
  description,
  icon,
  children,
  maxWidthClass = "max-w-lg",
  disableClose = false,
}: ModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      panelRef.current?.focus();
    }, 0);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !disableClose) {
        e.stopPropagation();
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = originalOverflow;
      previouslyFocused?.focus?.();
    };
  }, [isOpen, onClose, disableClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
      aria-describedby={description ? descriptionId : undefined}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 transition-opacity"
        onClick={() => {
          if (!disableClose) onClose();
        }}
        aria-hidden="true"
      />

      {/* Dialog Panel */}
      <div
        ref={panelRef}
        tabIndex={-1}
        className={cn(
          "relative z-10 w-full rounded-xl bg-[var(--surface)] border border-[var(--card-border)] shadow-lg flex flex-col max-h-[90dvh] overflow-hidden focus:outline-none",
          maxWidthClass
        )}
      >
        {(title || !disableClose) && (
          <div className="flex items-start justify-between gap-3 px-5 sm:px-6 pt-5 pb-4 border-b border-gray-100 dark:border-gray-800 shrink-0">
            <div className="min-w-0">
              {title && (
                <h2
                  id={titleId}
                  className="text-base sm:text-lg font-semibold text-[var(--text-heading)] truncate"
                >
                  {title}
                </h2>
              )}
              {description && (
                <p
                  id={descriptionId}
                  className="text-xs text-[var(--text-hint)] mt-0.5"
                >
                  {description}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={disableClose}
              aria-label="Close dialog"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-hint)] hover:text-[var(--foreground)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer shrink-0 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] dark:focus-visible:ring-[var(--color-accent-mint)]"
            >
              <X size={18} />
            </button>
          </div>
        )}

        <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-4">
          {children}
        </div>
      </div>
    </div>
  );
}
