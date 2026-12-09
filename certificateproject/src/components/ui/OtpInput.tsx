import { useRef, type ClipboardEvent, type KeyboardEvent } from "react";
import { OTP_LENGTH } from "./otp";


interface OtpInputProps {
  value: string[];
  onChange: (next: string[]) => void;
  /** Classes for each digit box (screens keep their own look). */
  inputClassName: string;
  /** Classes for the row of boxes. */
  className?: string;
  disabled?: boolean;
  invalid?: boolean;
}

/**
 * Six single-digit boxes: auto-advance on type, step back on Backspace,
 * and paste a whole code into any box.
 */
const OtpInput = ({ value, onChange, inputClassName, className = "flex justify-center gap-3", disabled, invalid }: OtpInputProps) => {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const focus = (index: number) => refs.current[Math.max(0, Math.min(OTP_LENGTH - 1, index))]?.focus();

  const setDigit = (index: number, digit: string) => {
    const next = [...value];
    next[index] = digit;
    onChange(next);
  };

  const handleChange = (index: number, raw: string) => {
    const digit = raw.replace(/\D/g, "").slice(-1);
    setDigit(index, digit);
    if (digit && index < OTP_LENGTH - 1) focus(index + 1);
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Backspace") return;
    if (!value[index] && index > 0) focus(index - 1);
    setDigit(index, "");
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const code = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!code) return;
    event.preventDefault();
    onChange(Array.from({ length: OTP_LENGTH }, (_, index) => code[index] ?? ""));
    focus(code.length - 1);
  };

  return (
    <div className={className}>
      {value.map((digit, index) => (
        <input
          key={index}
          ref={(element) => {
            refs.current[index] = element;
          }}
          type="tel"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          maxLength={1}
          value={digit}
          disabled={disabled}
          aria-label={`Digit ${index + 1} of ${OTP_LENGTH}`}
          aria-invalid={invalid || undefined}
          onChange={(event) => handleChange(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={handlePaste}
          className={inputClassName}
        />
      ))}
    </div>
  );
};

export default OtpInput;
