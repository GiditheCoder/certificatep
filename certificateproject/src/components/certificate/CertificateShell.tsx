import { useEffect, useState, type ReactNode } from "react";
import StateLogo from "@/images/owode.jpeg";
import Toaster from "@/components/ui/Toaster";

const SMALL_SCREEN_QUERY = "(max-width: 420px)";

/** Suggests a larger screen on phones, where the certificate layout is cramped. Dismissible. */
const SmallScreenNotice = () => {
  const [show, setShow] = useState(() => window.matchMedia(SMALL_SCREEN_QUERY).matches);

  useEffect(() => {
    const media = window.matchMedia(SMALL_SCREEN_QUERY);
    const onChange = (event: MediaQueryListEvent) => setShow(event.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  if (!show) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="small-screen-title">
      <div className="bg-white rounded-lg p-6 max-w-sm text-center shadow-lg">
        <h2 id="small-screen-title" className="text-xl font-bold text-red-600 mb-4">
          ⚠️ Screen Too Small
        </h2>
        <p className="text-gray-700 mb-4">For the best certificate view and proper formatting, please use a larger screen.</p>
        <button
          type="button"
          className="bg-[#11860F] text-white px-4 py-2 rounded-md hover:bg-[#0a5608] transition"
          onClick={() => setShow(false)}
        >
          Continue Anyway
        </button>
      </div>
    </div>
  );
};

interface CertificateShellProps {
  /** Shown on the right of the header (e.g. who is viewing). */
  headerAside?: ReactNode;
  /** Warn on very small screens; only useful when a certificate is shown. */
  warnOnSmallScreens?: boolean;
  children: ReactNode;
}

/** Page frame shared by the certificate screens: fixed header, main area and toasts. */
const CertificateShell = ({ headerAside, warnOnSmallScreens = false, children }: CertificateShellProps) => (
  <div className="min-h-screen bg-[#edf3ef] text-[#19221d] flex flex-col">
    {warnOnSmallScreens && <SmallScreenNotice />}
    <header className="flex justify-between items-center border-b border-[#d5e1d8] w-full px-4 sm:px-8 py-3 fixed top-0 left-0 bg-[#f8fbf8]/95 backdrop-blur z-40">
      <div className="flex items-center gap-2 sm:gap-3">
        <img src={StateLogo} alt="Ogun State logo" className="w-8 h-8 sm:w-10 sm:h-10 rounded-full" />
        <div>
          <p className="text-[10px] sm:text-xs uppercase tracking-[0.2em] text-[#55705c]">Digital certificate</p>
          <p className="text-sm sm:text-base font-bold text-[#1d3023]">Obafemi Owode Local Government</p>
        </div>
      </div>
      {headerAside && <div className="hidden sm:block text-right leading-tight text-sm">{headerAside}</div>}
    </header>
    <main className="flex flex-col items-center flex-grow mt-24 px-3 sm:px-6 pb-10">{children}</main>
    <Toaster />
  </div>
);

export default CertificateShell;
