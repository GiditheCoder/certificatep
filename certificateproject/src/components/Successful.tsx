import { Link } from "react-router-dom";
import Success from "../images/check-mark.png";
import Guard from "../images/guard.png";

/** Shown after a successful application payment. */
const Successful = () => (
  <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4 sm:p-10 md:p-20">
    <main className="bg-white rounded-lg shadow-lg p-6 sm:p-8 md:p-10 w-full max-w-md sm:max-w-lg md:max-w-2xl">
      <div className="flex justify-center mb-6">
        <img src={Success} alt="" className="w-24 h-24 sm:w-32 sm:h-32 md:w-40 md:h-40" />
      </div>

      <h1 className="text-xl sm:text-2xl font-bold text-gray-800 text-center mb-3">Payment Successful!</h1>
      <p className="text-sm sm:text-base text-[#475467] font-medium text-center mb-6 px-2 sm:px-0">
        Your payment has been processed successfully. Your certificate application will now proceed to review.
      </p>

      <div className="bg-green-50 border border-green-200 rounded-lg p-3 sm:p-4 mb-6">
        <div className="flex items-start gap-3">
          <img src={Guard} alt="" className="w-4 h-5 sm:w-5 sm:h-6 mt-0.5" />
          <div>
            <h2 className="font-semibold text-green-800 text-sm sm:text-base mb-1">Secure Payment</h2>
            <p className="text-xs sm:text-sm text-green-700 leading-relaxed">
              Your payment information is encrypted and secure. We do not store your card details.
            </p>
          </div>
        </div>
      </div>

      <Link
        to="/dashboard"
        className="block w-full text-center bg-green-600 hover:bg-green-700 text-white font-semibold py-2.5 sm:py-3 px-6 rounded-lg transition-colors text-sm sm:text-base"
      >
        Go to Dashboard
      </Link>
    </main>
  </div>
);

export default Successful;
