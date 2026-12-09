import type { ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { queryClient } from "@/lib/queryClient";
import { UserProvider } from "@/context/UserProvider";
import Toaster from "@/components/ui/Toaster";

/** App-wide providers. Router-dependent pieces live inside the router in App.tsx. */
const AppProviders = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>
    <UserProvider>{children}</UserProvider>
    {/* The only toast container: one per page would show each toast twice. */}
    <Toaster />
    {/* Rendered only in development; the package ships a no-op in production builds. */}
    <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-right" />
  </QueryClientProvider>
);

export default AppProviders;
