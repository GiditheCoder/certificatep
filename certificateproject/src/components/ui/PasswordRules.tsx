import { Check, Circle } from "lucide-react";
import { PASSWORD_RULES } from "@/lib/validation";

/** Live checklist of the password rules, ticked off as the user types. */
const PasswordRules = ({ value, id }: { value: string; id?: string }) => (
  <ul id={id} className="mt-2 space-y-1 text-xs" aria-label="Password requirements">
    {PASSWORD_RULES.map((rule) => {
      const met = rule.test(value);
      return (
        <li key={rule.id} className={`flex items-center gap-1.5 ${met ? "text-green-700" : "text-gray-500"}`}>
          {met ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Circle className="h-3 w-3" aria-hidden="true" />}
          <span>
            {rule.label}
            <span className="sr-only">{met ? " (done)" : " (not yet)"}</span>
          </span>
        </li>
      );
    })}
  </ul>
);

export default PasswordRules;
