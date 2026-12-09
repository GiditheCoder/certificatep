export const OTP_LENGTH = 6;

export const emptyOtp = (): string[] => Array.from({ length: OTP_LENGTH }, () => "");

/** Moves focus to the first OTP box inside `container` (e.g. after clearing a wrong code). */
export const focusFirstOtpBox = (container: HTMLElement | null) =>
  window.requestAnimationFrame(() => container?.querySelector("input")?.focus());
