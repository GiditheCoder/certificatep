import { Check } from "lucide-react";

const STEPS = ["Application form", "Review & declaration", "Payment"] as const;

/** Progress indicator for the application flow. `current` is 1-based. */
const ApplicationSteps = ({ current }: { current: 1 | 2 | 3 }) => (
  <ol className="mb-6 flex items-center justify-between gap-2" aria-label="Application progress">
    {STEPS.map((label, index) => {
      const step = index + 1;
      const done = step < current;
      const active = step === current;
      return (
        <li key={label} className="flex flex-1 items-center gap-2 last:flex-none">
          <span
            aria-current={active ? "step" : undefined}
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
              done
                ? "bg-green-700 text-white"
                : active
                  ? "border-2 border-green-700 text-green-700"
                  : "border border-gray-300 text-gray-400"
            }`}
          >
            {done ? <Check className="h-4 w-4" aria-hidden="true" /> : step}
          </span>
          <span className={`hidden text-xs font-medium sm:inline ${active ? "text-gray-900" : "text-gray-500"}`}>
            {label}
          </span>
          <span className="sr-only sm:hidden">{label}</span>
          {step < STEPS.length && <span className="h-px flex-1 bg-gray-200" aria-hidden="true" />}
        </li>
      );
    })}
  </ol>
);

export default ApplicationSteps;
