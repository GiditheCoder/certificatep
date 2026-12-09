import { useState } from "react";
import { ChevronDown } from "lucide-react";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MIN_YEAR = 1900;

interface Parts {
  day: string;
  month: string;
  year: string;
}

const EMPTY: Parts = { day: "", month: "", year: "" };

const parse = (value: string): Parts => {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return EMPTY;
  return { year: match[1]!, month: String(Number(match[2])), day: String(Number(match[3])) };
};

/** "YYYY-MM-DD" once all three parts are picked, otherwise "". */
const compose = ({ day, month, year }: Parts): string =>
  day && month && year ? `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}` : "";

const daysIn = (month: string, year: string) =>
  // Without a year yet, allow 29 February.
  month ? new Date(Number(year || 2000), Number(month), 0).getDate() : 31;

interface DateOfBirthInputProps {
  /** "YYYY-MM-DD" or "". */
  value: string;
  onChange: (value: string) => void;
  /** Id of the visible label for the group. */
  labelledBy: string;
  /** Id given to the first (day) select, so error links and focus land on the field. */
  id?: string;
  invalid?: boolean;
  describedBy?: string;
}

/**
 * Day / month / year dropdowns for a date of birth: quicker than paging a calendar back decades,
 * and phones show their own scroll wheels. Reports "YYYY-MM-DD" once complete, "" until then.
 */
const DateOfBirthInput = ({ value, onChange, labelledBy, id, invalid, describedBy }: DateOfBirthInputProps) => {
  const [parts, setParts] = useState<Parts>(() => parse(value));
  const [syncedValue, setSyncedValue] = useState(value);

  // Take a new value from the parent (e.g. a saved application loading), but keep a half-picked date.
  if (value !== syncedValue) {
    setSyncedValue(value);
    if (value && value !== compose(parts)) setParts(parse(value));
  }

  const now = new Date();
  const thisYear = now.getFullYear();
  const years = Array.from({ length: thisYear - MIN_YEAR + 1 }, (_, i) => String(thisYear - i));
  const maxDay = daysIn(parts.month, parts.year);
  // No future dates: in the current year, stop at this month and today.
  const isThisYear = Number(parts.year) === thisYear;
  const lastMonth = isThisYear ? now.getMonth() + 1 : 12;
  const lastDay = isThisYear && Number(parts.month) === now.getMonth() + 1 ? now.getDate() : maxDay;

  const update = (patch: Partial<Parts>) => {
    const next = { ...parts, ...patch };
    // Clamp a day or month the new choice no longer allows (e.g. 31 → 30 when switching to April).
    const nextIsThisYear = Number(next.year) === thisYear;
    if (nextIsThisYear && Number(next.month) > now.getMonth() + 1) next.month = "";
    const nextLastDay =
      nextIsThisYear && Number(next.month) === now.getMonth() + 1 ? now.getDate() : daysIn(next.month, next.year);
    if (Number(next.day) > nextLastDay) next.day = String(nextLastDay);
    setParts(next);
    const composed = compose(next);
    setSyncedValue(composed);
    onChange(composed);
  };

  const selectClass = `w-full appearance-none rounded-lg border bg-white py-2 pl-3 pr-8 font-medium focus:outline-none focus:ring-2 ${
    invalid ? "border-red-600 focus:ring-red-600" : "border-gray-300 focus:ring-green-600"
  }`;

  const field = (
    label: string,
    name: keyof Parts,
    options: { value: string; label: string }[],
    extra?: { id?: string }
  ) => (
    <div className="relative">
      <select
        id={extra?.id}
        aria-label={label}
        value={parts[name]}
        onChange={(event) => update({ [name]: event.target.value })}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className={`${selectClass} ${parts[name] ? "text-gray-900" : "text-gray-400"}`}
      >
        <option value="" disabled>
          {label}
        </option>
        {options.map((option) => (
          <option key={option.value} value={option.value} className="text-gray-900">
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        size={16}
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500"
      />
    </div>
  );

  return (
    <div role="group" aria-labelledby={labelledBy} className="grid grid-cols-[1fr_1.6fr_1.2fr] gap-2 sm:gap-3">
      {field(
        "Day",
        "day",
        Array.from({ length: lastDay }, (_, i) => ({ value: String(i + 1), label: String(i + 1) })),
        { id }
      )}
      {field(
        "Month",
        "month",
        MONTHS.slice(0, lastMonth).map((name, i) => ({ value: String(i + 1), label: name }))
      )}
      {field(
        "Year",
        "year",
        years.map((year) => ({ value: year, label: year }))
      )}
    </div>
  );
};

export default DateOfBirthInput;
