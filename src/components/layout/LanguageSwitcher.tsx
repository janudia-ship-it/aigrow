"use client";

import { useState, useEffect, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale } from "next-intl";
import { LOCALES, LOCALE_LABELS, type Locale } from "@/i18n/config";
import { setLocale } from "@/i18n/actions";
import { Globe, Check } from "lucide-react";

export function LanguageSwitcher({
  className = "",
}: {
  className?: string;
}) {
  const currentLocale = useLocale() as Locale;
  const router = useRouter();

  const [isPending, startTransition] = useTransition();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleLocaleChange = (newLocale: Locale) => {
    setIsOpen(false);

    if (newLocale === currentLocale) return;

    startTransition(async () => {
      await setLocale(newLocale);
      router.refresh();
    });
  };

  return (
    <div ref={containerRef} className={`relative inline-flex ${className}`}>
      {/* Globe icon button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        disabled={isPending}
        aria-label="Select language"
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)]
          text-[var(--foreground)]
          hover:bg-[var(--surface-muted)]
          transition-colors duration-150 cursor-pointer
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-[var(--color-primary)]
          dark:focus-visible:ring-[var(--color-accent-mint)]
          disabled:opacity-50"
      >
        <Globe className="h-4 w-4" />
      </button>

      {/* Language dropdown */}
      {isOpen && (
        <div
          role="menu"
          aria-label="Available languages"
          className="absolute right-0 top-full z-50 mt-2 min-w-44
            overflow-hidden rounded-xl
            border border-[var(--border)]
            bg-[var(--surface)]
            p-1.5 shadow-lg"
        >
          {LOCALES.map((localeKey) => (
            <button
              key={localeKey}
              type="button"
              role="menuitemradio"
              aria-checked={currentLocale === localeKey}
              disabled={isPending}
              onClick={() => handleLocaleChange(localeKey)}
              className={`flex w-full items-center gap-3 rounded-lg
                px-3 py-2.5 text-left text-sm
                transition-colors cursor-pointer
                hover:bg-[#E8F2EF] dark:hover:bg-[#102A27]
                disabled:opacity-50
                ${
                  currentLocale === localeKey
                    ? "font-semibold text-[var(--color-primary)] dark:text-[var(--color-accent-mint)]"
                    : "text-[var(--foreground)]"
                }`}
            >
              <span className="text-base" aria-hidden="true">
                {LOCALE_LABELS[localeKey].flag}
              </span>

              <span className="flex-1">
                {LOCALE_LABELS[localeKey].label}
              </span>

              {currentLocale === localeKey && (
                <Check aria-hidden="true" className="h-4 w-4 shrink-0" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
