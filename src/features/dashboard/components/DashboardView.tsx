"use client";

import { useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import {
  User,
  Calendar,
  Sprout,
  Cpu,
  UserRound,
  ArrowRight,
} from "lucide-react";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import type { UserProfile } from "@/features/auth/types/auth.types";

const emptySubscribe = () => () => {};

export function DashboardView({ user }: { user: UserProfile }) {
  const t = useTranslations("dashboard");
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const fullName =
    `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.userName;

  const formattedDate = isMounted
    ? new Date().toLocaleDateString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "";

  const quickLinks = [
    {
      title: "My Farm",
      description: "Monitor zones, blocks, weather & team members",
      href: "/farm",
      icon: Sprout,
    },
    {
      title: "Devices",
      description: "View sensors, actuators & fertigation controls",
      href: "/devices",
      icon: Cpu,
    },
    {
      title: "My Profile",
      description: "Update personal details & account security",
      href: "/profile",
      icon: UserRound,
    },
  ];

  return (
    <div className="text-[var(--foreground)] space-y-6">
      {/* Page Header */}
      <section
        aria-label="Welcome summary"
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border)]"
      >
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--foreground)]">
            {t("welcomeUser", { name: fullName })}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-hint)]">
            {t("overview")}
          </p>
        </div>
        {formattedDate && (
          <div className="inline-flex items-center gap-2 self-start sm:self-auto bg-[var(--surface)] px-3 py-1.5 rounded-lg border border-[var(--border)] text-xs font-medium text-[var(--text-hint)]">
            <Calendar className="w-3.5 h-3.5 text-[var(--text-heading)]" aria-hidden="true" />
            <span className="font-mono">{formattedDate}</span>
          </div>
        )}
      </section>

      {/* Quick Navigation */}
      <section aria-label="Quick navigation" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {quickLinks.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="group rounded-xl border border-[var(--card-border)] bg-[var(--surface)] p-4 flex items-center justify-between gap-3 hover:border-[var(--color-primary)] dark:hover:border-[var(--color-accent-mint)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] dark:focus-visible:ring-[var(--color-accent-mint)]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-[var(--color-fertigating-bg-light)] dark:bg-[var(--color-fertigating-bg-dark)] text-[var(--color-primary)] dark:text-[var(--color-accent-mint)] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-[var(--foreground)] group-hover:text-[var(--text-heading)] transition-colors">
                    {item.title}
                  </h2>
                  <p className="text-xs text-[var(--text-hint)] truncate mt-0.5">
                    {item.description}
                  </p>
                </div>
              </div>
              <ArrowRight
                className="w-4 h-4 text-[var(--text-hint)] group-hover:text-[var(--text-heading)] transition-colors shrink-0"
                aria-hidden="true"
              />
            </Link>
          );
        })}
      </section>

      {/* User Profile Card */}
      <section aria-label="Account overview" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* User Summary Widget */}
        <Card className="lg:col-span-1 flex flex-col items-center justify-center p-6 text-center">
          <div className="relative w-20 h-20 rounded-full overflow-hidden mb-3.5 border border-[var(--border)] bg-[var(--color-fertigating-bg-light)] dark:bg-[var(--color-fertigating-bg-dark)] flex items-center justify-center">
            {user.profilePictureUrl ? (
              <Image
                src={user.profilePictureUrl}
                alt={fullName}
                fill
                sizes="80px"
                className="object-cover"
              />
            ) : (
              <User
                className="w-10 h-10 text-[var(--text-heading)]"
                aria-hidden="true"
              />
            )}
          </div>

          <h2 className="text-base font-semibold text-[var(--foreground)]">
            {fullName}
          </h2>
          <p className="text-xs font-mono text-[var(--text-hint)] mb-3">
            @{user.userName}
          </p>

          <span className="inline-block text-xs font-medium px-2.5 py-1 rounded-md bg-[var(--color-fertigating-bg-light)] dark:bg-[var(--color-fertigating-bg-dark)] text-[var(--text-heading)] border border-[var(--color-fertigating-border-light)] dark:border-[var(--color-fertigating-border-dark)]">
            {user.role}
          </span>
        </Card>

        {/* Detailed Info Cards */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold text-[var(--foreground)]">
              {t("overview")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-lg bg-[var(--surface-muted)] border border-[var(--border)]">
                <dt className="text-xs font-medium text-[var(--text-hint)] mb-1">
                  {t("id")}
                </dt>
                <dd className="font-mono font-medium text-[var(--foreground)]">
                  #{user.id}
                </dd>
              </div>

              <div className="p-3 rounded-lg bg-[var(--surface-muted)] border border-[var(--border)]">
                <dt className="text-xs font-medium text-[var(--text-hint)] mb-1">
                  {t("username")}
                </dt>
                <dd className="font-medium text-[var(--foreground)]">
                  {user.userName}
                </dd>
              </div>

              <div className="p-3 rounded-lg bg-[var(--surface-muted)] border border-[var(--border)]">
                <dt className="text-xs font-medium text-[var(--text-hint)] mb-1">
                  {t("email")}
                </dt>
                <dd className="font-medium text-[var(--foreground)] break-all">
                  {user.email || t("notProvided")}
                </dd>
              </div>

              <div className="p-3 rounded-lg bg-[var(--surface-muted)] border border-[var(--border)]">
                <dt className="text-xs font-medium text-[var(--text-hint)] mb-1">
                  {t("role")}
                </dt>
                <dd className="font-medium text-[var(--foreground)]">
                  {user.role}
                </dd>
              </div>

              <div className="p-3 rounded-lg bg-[var(--surface-muted)] border border-[var(--border)]">
                <dt className="text-xs font-medium text-[var(--text-hint)] mb-1">
                  {t("phoneNumber")}
                </dt>
                <dd className="font-mono font-medium text-[var(--foreground)]">
                  {user.phoneNumber || t("notProvided")}
                </dd>
              </div>

              <div className="p-3 rounded-lg bg-[var(--surface-muted)] border border-[var(--border)]">
                <dt className="text-xs font-medium text-[var(--text-hint)] mb-1">
                  {t("country")}
                </dt>
                <dd className="font-medium text-[var(--foreground)]">
                  {user.country || t("notProvided")}
                </dd>
              </div>

              <div className="sm:col-span-2 p-3 rounded-lg bg-[var(--surface-muted)] border border-[var(--border)]">
                <dt className="text-xs font-medium text-[var(--text-hint)] mb-1">
                  {t("address")}
                </dt>
                <dd className="font-medium text-[var(--foreground)]">
                  {user.address || t("notProvided")}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
