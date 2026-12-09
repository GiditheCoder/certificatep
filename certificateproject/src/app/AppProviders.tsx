import type { ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { queryClient } from "@/lib/queryClient";
import { UserProvider } from "@/context/UserContext.jsx";

/** App-wide providers. Router-dependent pieces live inside the router in App.tsx. */
const AppProviders = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>
    <UserProvider>{children}</UserProvider>
    {/* Rendered only in development; the package ships a no-op in production builds. */}
    <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-left" />
  </QueryClientProvider>
);

export default AppProviders;
