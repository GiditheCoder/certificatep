import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { setUnauthorizedHandler } from "@/lib/http";
import { queryClient } from "@/lib/queryClient";
import { clearSession, getRole, getToken, loginPathFor } from "@/lib/session";

/**
 * When an authenticated request comes back 401, sign the user out once,
 * drop cached data and send them to the matching login page.
 */
const SessionExpiryHandler = () => {
  const navigate = useNavigate();

  useEffect(
    () =>
      setUnauthorizedHandler(() => {
        if (!getToken()) return; // already handled (several requests can fail together)
        const role = getRole();
        clearSession();
        queryClient.clear();
        toast.error("Your session has expired. Please sign in again.");
        navigate(loginPathFor(role), { replace: true });
      }),
    [navigate]
  );

  return null;
};

export default SessionExpiryHandler;
