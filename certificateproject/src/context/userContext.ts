import { createContext, useContext } from "react";
import type { SessionUser } from "@/lib/session";

export interface UserContextValue {
  user: SessionUser | null;
  /** Replaces the signed-in user and persists it with the session. */
  updateUser: (user: SessionUser | null) => void;
}

export const UserContext = createContext<UserContextValue>({ user: null, updateUser: () => {} });

export const useUser = () => useContext(UserContext);
