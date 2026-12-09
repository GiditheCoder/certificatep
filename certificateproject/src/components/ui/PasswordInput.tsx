import { useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";

interface PasswordInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  /** Classes for the wrapper (defaults to `relative`). */
  wrapperClassName?: string;
  /** Classes for the show/hide button. */
  toggleClassName?: string;
  iconSize?: number;
}

/** Password field with a show/hide toggle. Styling comes from the screen using it. */
const PasswordInput = ({
  wrapperClassName = "relative",
  toggleClassName = "absolute inset-y-0 right-3 flex items-center text-gray-500 hover:text-gray-700",
  iconSize = 18,
  ...inputProps
}: PasswordInputProps) => {
  const [visible, setVisible] = useState(false);
  const label = typeof inputProps["aria-label"] === "string" ? inputProps["aria-label"] : "password";

  return (
    <div className={wrapperClassName}>
      <input {...inputProps} type={visible ? "text" : "password"} />
      <button
        type="button"
        onClick={() => setVisible((value) => !value)}
        aria-label={`${visible ? "Hide" : "Show"} ${label}`}
        className={toggleClassName}
      >
        {visible ? <EyeOff size={iconSize} /> : <Eye size={iconSize} />}
      </button>
    </div>
  );
};

export default PasswordInput;
