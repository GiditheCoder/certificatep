import { Navigate, Outlet, useLocation } from "react-router-dom";
import { getRole, getToken, homePathFor, isStaffRole, loginPathFor, type Role } from "@/lib/session";

interface RequireAuthProps {
  /** Roles allowed to see the nested routes. */
  allow: readonly Role[];
}

/**
 * Layout route that only renders its children for a signed-in user with an
 * allowed role. Signed-out users go to the right login page (and come back
 * afterwards via `state.from`); users with the wrong role go to their own home.
 */
const RequireAuth = ({ allow }: RequireAuthProps) => {
  const location = useLocation();
  const role = getRole();

  if (!getToken() || !role) {
    const staffOnly = allow.every((allowed) => isStaffRole(allowed));
    return <Navigate to={loginPathFor(staffOnly ? "admin" : "applicant")} replace state={{ from: location }} />;
  }

  if (!allow.includes(role)) {
    return <Navigate to={homePathFor(role)} replace />;
  }

  return <Outlet />;
};

export default RequireAuth;
