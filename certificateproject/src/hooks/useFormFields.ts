import { useCallback, useState, type ChangeEvent } from "react";

export type FieldErrors<T> = Partial<Record<keyof T | (string & {}), string>>;

/**
 * Text-form state: values, per-field errors and a change handler that clears
 * a field's error as the user types. Inputs must have `name` set to the field key.
 */
export const useFormFields = <T extends { [K in keyof T]: string }>(initialValues: T) => {
  const [values, setValues] = useState<T>(initialValues);
  const [errors, setErrors] = useState<FieldErrors<T>>({});

  const handleChange = useCallback((event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: "" }));
  }, []);

  const reset = useCallback(() => {
    setValues(initialValues);
    setErrors({});
  }, [initialValues]);

  /** Sets errors and returns true when there are none. */
  const validate = useCallback((nextErrors: FieldErrors<T>) => {
    const clean = Object.fromEntries(Object.entries(nextErrors).filter(([, message]) => Boolean(message)));
    setErrors(clean as FieldErrors<T>);
    return Object.keys(clean).length === 0;
  }, []);

  return { values, setValues, errors, setErrors, handleChange, reset, validate };
};
