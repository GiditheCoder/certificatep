import { ToastContainer } from "react-toastify";

/**
 * The app's toast container with its standard settings.
 * TODO(phase 5): render once in AppProviders when no legacy screen mounts its own
 * container any more (two containers would show every toast twice).
 */
const Toaster = () => (
  <ToastContainer position="top-center" autoClose={3000} closeOnClick pauseOnHover draggable theme="colored" />
);

export default Toaster;
