import { useStates, useLgas } from "@/api/locations";
import { DEFAULT_STATE } from "./locations";

interface LocationSelectsProps {
  state: string;
  lga: string;
  onChange: (next: { state: string; lga: string }) => void;
  /** Label for the empty LGA choice. */
  allLgasLabel?: string;
  disabled?: boolean;
  selectClassName?: string;
  labelClassName?: string;
}

/** State and LGA dropdowns; changing the state clears the LGA. */
const LocationSelects = ({
  state,
  lga,
  onChange,
  allLgasLabel = "All LGAs",
  disabled = false,
  selectClassName = "rounded border border-gray-300 bg-white px-3 py-2",
  labelClassName = "flex flex-col gap-1 text-sm font-medium",
}: LocationSelectsProps) => {
  const states = useStates();
  const lgas = useLgas(state);
  const stateOptions = states.data?.length
    ? states.data.includes(DEFAULT_STATE)
      ? states.data
      : [DEFAULT_STATE, ...states.data]
    : [DEFAULT_STATE];

  return (
    <>
      <label className={labelClassName}>
        State
        <select
          value={state}
          onChange={(event) => onChange({ state: event.target.value, lga: "" })}
          disabled={disabled}
          className={selectClassName}
        >
          {stateOptions.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <label className={labelClassName}>
        LGA
        <select
          value={lga}
          onChange={(event) => onChange({ state, lga: event.target.value })}
          disabled={disabled || lgas.isLoading}
          className={selectClassName}
        >
          <option value="">{lgas.isLoading ? "Loading LGAs..." : allLgasLabel}</option>
          {(lgas.data ?? []).map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
        {lgas.isError && <span className="text-xs font-normal text-red-600">Unable to load LGAs for {state}.</span>}
      </label>
    </>
  );
};

export default LocationSelects;
