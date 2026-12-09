import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useUser } from "@/context/userContext";
import { clearSession, getRole, loginPathFor } from "@/lib/session";

/** Signs out: clears the session and cached data, then goes to the right login page. */
export const useSignOut = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { updateUser } = useUser();

  return useCallback(() => {
    const role = getRole();
    clearSession();
    queryClient.clear();
    updateUser(null);
    navigate(loginPathFor(role), { replace: true });
  }, [navigate, queryClient, updateUser]);
};
