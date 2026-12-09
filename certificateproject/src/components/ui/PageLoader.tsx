import { Loader2 } from "lucide-react";

/** Shown while a screen's code is being fetched. */
const PageLoader = () => (
  <div role="status" className="flex min-h-screen items-center justify-center gap-2 text-gray-500">
    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
    <span className="text-sm">Loading…</span>
  </div>
);

export default PageLoader;
