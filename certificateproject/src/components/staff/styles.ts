/**
 * Shared class names for the staff portal (officials and super admins), so every screen uses the
 * same green-and-white look: soft tinted canvas, white rounded cards, hairline borders.
 */

export const CARD = "rounded-2xl border border-gray-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]";

const BUTTON_BASE =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60";

export const BUTTON_PRIMARY = `${BUTTON_BASE} bg-green-600 text-white shadow-sm hover:bg-green-700`;
export const BUTTON_SECONDARY = `${BUTTON_BASE} border border-gray-200 bg-white text-gray-700 shadow-sm hover:bg-gray-50`;
export const BUTTON_DANGER = `${BUTTON_BASE} bg-red-600 text-white shadow-sm hover:bg-red-700`;
export const BUTTON_DANGER_OUTLINE = `${BUTTON_BASE} border border-red-200 bg-white text-red-700 hover:bg-red-50`;
export const BUTTON_GHOST = `${BUTTON_BASE} text-gray-600 hover:bg-gray-100 hover:text-gray-900`;

export const LABEL = "mb-1.5 block text-sm font-medium text-gray-700";

export const INPUT =
  "w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 shadow-sm placeholder:text-gray-400 transition focus:border-green-500 focus:outline-none focus:ring-4 focus:ring-green-500/10 disabled:bg-gray-50 disabled:text-gray-500";

export const INPUT_ERROR =
  "border-red-300 focus:border-red-500 focus:ring-red-500/10";

/** Input classes with the error style when `hasError`. */
export const inputClass = (hasError = false) => (hasError ? `${INPUT} ${INPUT_ERROR}` : INPUT);

/** Tighter fields for filter bars on phones, so they don't take the whole screen. */
export const COMPACT_INPUT = INPUT.replace("py-2.5", "py-2 sm:py-2.5");
export const COMPACT_LABEL = "flex flex-col gap-1 text-xs font-medium text-gray-700 sm:gap-1.5 sm:text-sm";

export const FIELD_ERROR = "mt-1.5 text-xs font-medium text-red-600";

export const ALERT_ERROR = "rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700";
export const ALERT_SUCCESS = "rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800";
export const ALERT_WARNING = "rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800";

export const MODAL_BACKDROP = "fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 p-4 backdrop-blur-sm";
export const MODAL_PANEL = "w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl ring-1 ring-gray-200";

export const TABLE_HEAD = "bg-gray-50/80 text-left text-xs font-semibold uppercase tracking-wide text-gray-500";
