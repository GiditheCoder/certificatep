import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { Loader2, Pencil, Trash2, UserPlus, Users } from "lucide-react";
import { useRemoveStaff, useStaffList, useUpdateStaff, type RegisterAdminInput } from "@/api/admin";
import { useLgas } from "@/api/locations";
import { getErrorMessage } from "@/lib/http";
import type { Admin } from "@/types/api";
import {
  ALERT_ERROR,
  BUTTON_DANGER,
  BUTTON_PRIMARY,
  BUTTON_SECONDARY,
  CARD,
  COMPACT_INPUT,
  COMPACT_LABEL,
  FIELD_ERROR,
  LABEL,
  MODAL_BACKDROP,
  MODAL_PANEL,
  TABLE_HEAD,
  inputClass,
} from "@/components/staff/styles";
import { Avatar, EmptyState, LoadingState } from "@/components/staff/ui";

const PAGE_SIZE = 10;

const FIELDS: ReadonlyArray<{ name: Exclude<keyof RegisterAdminInput, "lga">; label: string; type?: string }> = [
  { name: "firstName", label: "First name" },
  { name: "lastName", label: "Last name" },
  { name: "email", label: "Email", type: "email" },
  { name: "phone", label: "Phone", type: "tel" },
  { name: "position", label: "Position" },
  { name: "staffID", label: "Staff ID" },
];

const fullName = (admin: Admin) => `${admin.firstName ?? ""} ${admin.lastName ?? ""}`.trim() || admin.email;

const SignInStatus = ({ admin }: { admin: Admin }) =>
  admin.mustResetPassword ? (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-600/20">
      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
      Not signed in yet
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-600/15">
      <span className="h-1.5 w-1.5 rounded-full bg-green-500" aria-hidden="true" />
      Active
    </span>
  );

/** Edit a staff member; only the fields that changed are sent. */
const EditStaffDialog = ({ admin, onClose }: { admin: Admin; onClose: () => void }) => {
  const update = useUpdateStaff();
  const lgas = useLgas("Ogun");
  const initial: RegisterAdminInput = {
    firstName: admin.firstName ?? "",
    lastName: admin.lastName ?? "",
    email: admin.email ?? "",
    phone: admin.phone ?? "",
    position: admin.position ?? "",
    staffID: admin.staffID ?? "",
    lga: admin.lga ?? "",
  };
  const [values, setValues] = useState(initial);
  const [error, setError] = useState("");

  const changed = (Object.keys(values) as Array<keyof RegisterAdminInput>).filter(
    (key) => values[key].trim() !== initial[key].trim()
  );

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (changed.length === 0) {
      onClose();
      return;
    }
    if (changed.some((key) => !values[key].trim())) {
      setError("Fields can't be left empty.");
      return;
    }
    try {
      await update.mutateAsync({
        id: admin._id,
        input: Object.fromEntries(changed.map((key) => [key, values[key].trim()])),
      });
      toast.success("Staff details updated.");
      onClose();
    } catch (updateError) {
      setError(getErrorMessage(updateError, "Could not update this staff member."));
    }
  };

  return (
    <div className={MODAL_BACKDROP} role="dialog" aria-modal="true" aria-labelledby="edit-staff-title">
      <form onSubmit={handleSubmit} className={`${MODAL_PANEL} max-h-[90vh] max-w-lg overflow-y-auto`} noValidate>
        <h2 id="edit-staff-title" className="text-lg font-semibold text-gray-900">
          Edit staff member
        </h2>
        <p className="mt-1 text-sm text-gray-500">Only the fields you change are updated.</p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {FIELDS.map((field) => (
            <div key={field.name}>
              <label htmlFor={`staff-${field.name}`} className={LABEL}>
                {field.label}
              </label>
              <input
                id={`staff-${field.name}`}
                type={field.type ?? "text"}
                value={values[field.name]}
                onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
                className={inputClass()}
              />
            </div>
          ))}
          <div className="sm:col-span-2">
            <label htmlFor="staff-lga" className={LABEL}>
              LGA
            </label>
            <select
              id="staff-lga"
              value={values.lga}
              onChange={(event) => setValues((current) => ({ ...current, lga: event.target.value }))}
              className={inputClass()}
            >
              {values.lga && !(lgas.data ?? []).includes(values.lga) && <option value={values.lga}>{values.lga}</option>}
              {(lgas.data ?? []).map((lga) => (
                <option key={lga} value={lga}>
                  {lga}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && <p className={`${FIELD_ERROR} mt-4`}>{error}</p>}

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={BUTTON_SECONDARY} disabled={update.isPending}>
            Cancel
          </button>
          <button type="submit" className={BUTTON_PRIMARY} disabled={update.isPending}>
            {update.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Save changes
          </button>
        </div>
      </form>
    </div>
  );
};

const RemoveStaffDialog = ({ admin, onClose }: { admin: Admin; onClose: () => void }) => {
  const remove = useRemoveStaff();

  const handleRemove = async () => {
    try {
      await remove.mutateAsync(admin._id);
      toast.success(`${fullName(admin)} was removed.`);
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not remove this staff member."));
    }
  };

  return (
    <div className={MODAL_BACKDROP} role="dialog" aria-modal="true" aria-labelledby="remove-staff-title">
      <div className={MODAL_PANEL}>
        <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600 ring-1 ring-inset ring-red-600/10">
          <Trash2 className="h-5 w-5" aria-hidden="true" />
        </span>
        <h2 id="remove-staff-title" className="text-lg font-semibold capitalize text-gray-900">
          Remove {fullName(admin)}?
        </h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-600">
          <li>They are signed out now and can&apos;t sign in again.</li>
          <li>Their name stays on applications they approved or rejected.</li>
          <li>Their email can&apos;t be used for a new account.</li>
        </ul>
        <p className="mt-3 text-sm font-medium text-gray-700">This can&apos;t be undone.</p>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className={BUTTON_SECONDARY} disabled={remove.isPending}>
            Cancel
          </button>
          <button type="button" onClick={handleRemove} className={BUTTON_DANGER} disabled={remove.isPending}>
            {remove.isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            Remove staff
          </button>
        </div>
      </div>
    </div>
  );
};

/** Super admin: every LGA staff member, with edit and remove. */
const StaffList = () => {
  const [lga, setLga] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Admin | null>(null);
  const [removing, setRemoving] = useState<Admin | null>(null);
  const lgas = useLgas("Ogun");
  const staff = useStaffList({ page, limit: PAGE_SIZE, lga });

  const rows = staff.data?.data ?? [];
  const total = staff.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const actions = (admin: Admin) => (
    <div className="flex justify-end gap-1">
      <button
        type="button"
        onClick={() => setEditing(admin)}
        className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900"
        aria-label={`Edit ${fullName(admin)}`}
        title="Edit"
      >
        <Pencil className="h-4 w-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => setRemoving(admin)}
        className="rounded-lg p-2 text-gray-500 transition hover:bg-red-50 hover:text-red-600"
        aria-label={`Remove ${fullName(admin)}`}
        title="Remove"
      >
        <Trash2 className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      <section className={CARD}>
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-end sm:justify-between sm:p-5">
          <label className={`${COMPACT_LABEL} sm:w-64`}>
            LGA
            <select
              value={lga}
              onChange={(event) => {
                setLga(event.target.value);
                setPage(1);
              }}
              className={COMPACT_INPUT}
            >
              <option value="">All LGAs</option>
              {(lgas.data ?? []).map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <Link to="/adminspec?view=registerOfficial" className={BUTTON_PRIMARY}>
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Register official
          </Link>
        </div>

        {staff.isLoading ? (
          <LoadingState label="Loading staff…" />
        ) : staff.isError ? (
          <div className="p-5">
            <p role="alert" className={ALERT_ERROR}>
              {getErrorMessage(staff.error, "Unable to load staff.")}
            </p>
          </div>
        ) : rows.length === 0 ? (
          <EmptyState icon={Users} title="No staff found" description={lga ? "No staff in this LGA yet." : "Register an official to get started."} />
        ) : (
          <div className={`transition-opacity ${staff.isFetching ? "opacity-60" : ""}`}>
            {/* Phones: one card per staff member. */}
            <ul className="divide-y divide-gray-100 md:hidden">
              {rows.map((admin) => (
                <li key={admin._id} className="flex items-start gap-3 px-4 py-3.5">
                  <Avatar name={fullName(admin)} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold capitalize text-gray-900">{fullName(admin)}</p>
                    <p className="truncate text-xs text-gray-500">{admin.email}</p>
                    <p className="mt-1 truncate text-xs text-gray-500">
                      {[admin.position, admin.lga, admin.staffID].filter(Boolean).join(" · ")}
                    </p>
                    <div className="mt-2">
                      <SignInStatus admin={admin} />
                    </div>
                  </div>
                  {actions(admin)}
                </li>
              ))}
            </ul>

            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full text-sm">
                <thead className={TABLE_HEAD}>
                  <tr>
                    {["Staff member", "Position", "LGA", "Staff ID", "Phone", "Status", ""].map((text, index) => (
                      <th key={index} scope="col" className="whitespace-nowrap px-5 py-3 first:pl-6">
                        {text}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {rows.map((admin) => (
                    <tr key={admin._id} className="transition-colors hover:bg-green-50/30">
                      <td className="px-5 py-3.5 pl-6">
                        <span className="flex items-center gap-3">
                          <Avatar name={fullName(admin)} size="sm" />
                          <span className="min-w-0">
                            <span className="block whitespace-nowrap font-medium capitalize text-gray-900">{fullName(admin)}</span>
                            <span className="block text-xs text-gray-500">{admin.email}</span>
                          </span>
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-gray-600">{admin.position || "—"}</td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-gray-600">{admin.lga || "—"}</td>
                      <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-gray-500">{admin.staffID || "—"}</td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-gray-600">{admin.phone || "—"}</td>
                      <td className="px-5 py-3.5">
                        <SignInStatus admin={admin} />
                      </td>
                      <td className="px-5 py-3.5">{actions(admin)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      <nav className="flex flex-wrap items-center justify-between gap-2 text-sm" aria-label="Staff pages">
        <span className="text-gray-500">
          Page {page} of {pageCount} · {total.toLocaleString()} staff
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setPage((current) => current - 1)}
            disabled={page <= 1 || staff.isFetching}
            className={`${BUTTON_SECONDARY} px-3 py-1.5`}
          >
            Previous
          </button>
          <button
            type="button"
            onClick={() => setPage((current) => current + 1)}
            disabled={page >= pageCount || staff.isFetching}
            className={`${BUTTON_SECONDARY} px-3 py-1.5`}
          >
            Next
          </button>
        </div>
      </nav>

      {editing && <EditStaffDialog admin={editing} onClose={() => setEditing(null)} />}
      {removing && <RemoveStaffDialog admin={removing} onClose={() => setRemoving(null)} />}
    </div>
  );
};

export default StaffList;
