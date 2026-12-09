import { cssTransition, ToastContainer } from "react-toastify";
import "./toaster.css";

/** Slides in from the side and slides back out with a fade (styles in toaster.css). */
const SlideFade = cssTransition({
  enter: "toast-slide-in",
  exit: "toast-slide-out",
  collapseDuration: 250,
});

/** The app's single toast container (rendered in AppProviders). */
const Toaster = () => (
  <ToastContainer
    position="top-right"
    autoClose={3500}
    hideProgressBar
    closeButton={false}
    newestOnTop
    closeOnClick
    pauseOnHover
    draggable
    theme="colored"
    transition={SlideFade}
  />
);

export default Toaster;
