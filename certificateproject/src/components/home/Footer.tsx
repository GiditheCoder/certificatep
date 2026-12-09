import StateLogo from "@/images/owode.jpeg";

/** Site footer: LGA identity, support contact and opening hours. */
const Footer = () => (
  <footer className="bg-[#1D2939] text-white">
    <div className="mx-auto px-4 sm:px-6 md:px-8 py-8 sm:py-10">
      <div className="flex flex-col md:flex-row justify-between items-start gap-6">
        <div className="flex items-start space-x-3 sm:space-x-4">
          <img src={StateLogo} alt="Ogun State Logo" className="w-12 h-12 sm:w-14 sm:h-14 mt-1" />
          <div>
            <p className="font-semibold text-base sm:text-lg text-white">Obafemi Owode Local Government</p>
            <p className="text-xs sm:text-sm text-gray-300">State of Origin Acquisition Portal</p>
          </div>
        </div>

        <address className="not-italic text-left text-sm sm:text-base">
          <h2 className="font-medium text-sm sm:text-base mb-2">Contact Us</h2>
          <p className="text-xs sm:text-sm text-gray-300">
            <a href="tel:+234702001000" className="hover:text-white">
              +234 702 001 000
            </a>{" "}
            - Support Line
          </p>
          <p className="text-xs sm:text-sm text-gray-300 mt-2 leading-snug">
            <span className="font-medium text-gray-200">Open Hours of Government:</span> <br className="sm:hidden" />
            Mon - Fri: 8.00 am - 6.00 pm.
          </p>
        </address>
      </div>

      <div className="mt-6 sm:mt-8 border-t border-gray-600 pt-3 sm:pt-4">
        <p className="text-[10px] sm:text-xs text-gray-400 text-left">© OBAFEMI OWODE LOCAL GOVERNMENT. All rights reserved.</p>
      </div>
    </div>
  </footer>
);

export default Footer;
