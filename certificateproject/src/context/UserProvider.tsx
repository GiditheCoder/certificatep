import { useCallback, useMemo, useState, type ReactNode } from "react";
import { getSessionUser, getToken, setSession, type SessionUser } from "@/lib/session";
import { UserContext } from "./userContext";

export const UserProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<SessionUser | null>(getSessionUser);

  const updateUser = useCallback((next: SessionUser | null) => {
    setUser(next);
    const token = getToken();
    if (next && token) setSession(token, next);
  }, []);

  const value = useMemo(() => ({ user, updateUser }), [user, updateUser]);
  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
};
