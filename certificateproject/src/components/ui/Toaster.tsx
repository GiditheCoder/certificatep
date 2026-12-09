import { ToastContainer } from "react-toastify";

/** The app's single toast container (rendered in AppProviders). */
const Toaster = () => (
  <ToastContainer position="top-center" autoClose={3000} closeOnClick pauseOnHover draggable theme="colored" />
);

export default Toaster;
