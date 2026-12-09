import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 bg-[var(--background)] text-[var(--foreground)] text-center">
      <h1 className="text-5xl font-extrabold text-[var(--text-heading)] mb-2">404</h1>
      <p className="text-sm text-[var(--color-text-muted)] mb-6 max-w-sm">
        The page you are looking for does not exist or may have been moved.
      </p>
      <Link
        href="/login"
        className={buttonVariants({ variant: "default", shape: "default" })}
      >
        Back to Login
      </Link>
    </main>
  );
}
