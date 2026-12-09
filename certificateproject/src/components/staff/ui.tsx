import type { ReactNode } from "react";
import { Loader2, type LucideIcon } from "lucide-react";
import { CARD } from "./styles";

// ---------------------------------------------------------------- Card

interface CardProps {
  title?: ReactNode;
  description?: ReactNode;
  /** Shown on the right of the card header. */
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
  /** Padding for the body; off for edge-to-edge lists and tables. */
  padded?: boolean;
}

export const Card = ({ title, description, actions, children, className = "", padded = true }: CardProps) => (
  <section className={`${CARD} ${className}`}>
    {(title || actions) && (
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 px-5 py-4 sm:px-6">
        <div className="min-w-0">
          {title && <h2 className="text-base font-semibold text-gray-900">{title}</h2>}
          {description && <p className="mt-0.5 text-sm text-gray-500">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </header>
    )}
    <div className={padded ? "p-5 sm:p-6" : ""}>{children}</div>
  </section>
);

// ---------------------------------------------------------------- StatCard

export type Tone = "green" | "emerald" | "red" | "amber" | "blue" | "gray";

const TONES: Record<Tone, string> = {
  green: "bg-green-50 text-green-700 ring-green-600/10",
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-600/10",
  red: "bg-red-50 text-red-600 ring-red-600/10",
  amber: "bg-amber-50 text-amber-600 ring-amber-600/10",
  blue: "bg-sky-50 text-sky-700 ring-sky-600/10",
  gray: "bg-gray-100 text-gray-600 ring-gray-500/10",
};

interface StatCardProps {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  tone?: Tone;
  hint?: ReactNode;
  loading?: boolean;
}

export const StatCard = ({ label, value, icon: Icon, tone = "green", hint, loading }: StatCardProps) => (
  <div className={`${CARD} p-5`}>
    <div className="flex items-start justify-between gap-3">
      <p className="text-sm font-medium text-gray-500">{label}</p>
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${TONES[tone]}`}>
        <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
      </span>
    </div>
    <p className="mt-3 text-3xl font-semibold tracking-tight text-gray-900 tabular-nums">
      {loading ? <span className="inline-block h-8 w-16 animate-pulse rounded-lg bg-gray-100 align-middle" /> : value}
    </p>
    {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
  </div>
);

// ---------------------------------------------------------------- SegmentedTabs

interface SegmentedTabsProps<T extends string | undefined> {
  label: string;
  options: ReadonlyArray<{ label: string; value: T; count?: number }>;
  value: T;
  onChange: (value: T) => void;
}

/** Pill-style tab switcher. */
export const SegmentedTabs = <T extends string | undefined>({ label, options, value, onChange }: SegmentedTabsProps<T>) => (
  <div role="tablist" aria-label={label} className="inline-flex max-w-full overflow-x-auto rounded-xl bg-gray-100 p-1">
    {options.map((option) => {
      const active = option.value === value;
      return (
        <button
          key={option.label}
          type="button"
          role="tab"
          aria-selected={active}
          onClick={() => onChange(option.value)}
          className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
            active ? "bg-white text-gray-900 shadow-sm ring-1 ring-gray-200/70" : "text-gray-500 hover:text-gray-800"
          }`}
        >
          {option.label}
          {option.count !== undefined && (
            <span
              className={`rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                active ? "bg-green-50 text-green-700" : "bg-gray-200/70 text-gray-500"
              }`}
            >
              {option.count}
            </span>
          )}
        </button>
      );
    })}
  </div>
);

// ---------------------------------------------------------------- states

export const LoadingState = ({ label }: { label: string }) => (
  <div role="status" className="flex items-center justify-center gap-2.5 px-6 py-14 text-sm text-gray-500">
    <Loader2 className="h-5 w-5 animate-spin text-green-600" aria-hidden="true" />
    {label}
  </div>
);

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
}

export const EmptyState = ({ icon: Icon, title, description, action }: EmptyStateProps) => (
  <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
    <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-green-50 text-green-600 ring-1 ring-inset ring-green-600/10">
      <Icon className="h-6 w-6" aria-hidden="true" />
    </span>
    <p className="text-sm font-semibold text-gray-900">{title}</p>
    {description && <p className="mt-1 max-w-sm text-sm text-gray-500">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

/** Round avatar: a photo when there is one, otherwise initials. */
export const Avatar = ({ src, name, size = "md" }: { src?: string | null; name?: string; size?: "sm" | "md" | "lg" }) => {
  const sizes = { sm: "h-9 w-9 text-xs", md: "h-11 w-11 text-sm", lg: "h-24 w-24 text-2xl" };
  const initials =
    (name ?? "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join("")
      .toUpperCase() || "?";
  return src ? (
    <img src={src} alt="" className={`${sizes[size]} shrink-0 rounded-full object-cover ring-2 ring-white shadow-sm`} />
  ) : (
    <span
      className={`${sizes[size]} flex shrink-0 items-center justify-center rounded-full bg-green-100 font-semibold text-green-800 ring-2 ring-white`}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
};
