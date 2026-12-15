import { useState } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Menu, X } from "lucide-react";
import DigitalApplication from "@/images/DigitalApplication.png";
import GovernmentApproved from "@/images/GovernmentApproved.png";
import OgunMap from "@/images/OgunMap.png";
import NigerianMap from "@/images/Nigerianmap.png";
import Speed from "@/images/speed.png";
import StateLogo from "@/images/owode.jpeg";

const FLOATING_CARDS = [
  {
    src: GovernmentApproved,
    alt: "100% Government Approved",
    position: "top-[5%] left-[5%] sm:left-[10%] xl:left-[15%]",
    size: "w-32 sm:w-40 xl:w-48",
    rise: -15,
    duration: 3,
  },
  {
    src: DigitalApplication,
    alt: "Digital Applications",
    position: "top-[5%] right-[5%] sm:right-[8%] xl:right-[10%]",
    size: "w-36 sm:w-44 xl:w-52",
    rise: -10,
    duration: 2.8,
  },
  {
    src: Speed,
    alt: "Fast Processing Speed",
    position: "bottom-[5%] left-1/2 -translate-x-1/2",
    size: "w-32 sm:w-40 xl:w-44",
    rise: -12,
    duration: 3.5,
  },
];

const SECONDARY_BUTTON =
  "inline-flex items-center justify-center bg-white text-black border border-[#D0D5DD] font-semibold rounded-lg shadow hover:bg-gray-50 transition-all text-xs sm:text-sm md:text-base px-3 sm:px-4 md:px-6 py-1 sm:py-2 md:py-3 max-w-[200px] sm:max-w-none w-auto";
const PRIMARY_BUTTON =
  "inline-flex items-center justify-center bg-[#11860F] text-white font-semibold rounded-lg shadow hover:bg-[#0c670b] transition-all text-xs sm:text-sm md:text-base px-3 sm:px-5 md:px-6 py-1 sm:py-2 md:py-3 max-w-[200px] sm:max-w-none w-auto";

/** Landing hero: site header, headline, calls to action and the animated map. */
const Hero = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const reduceMotion = useReducedMotion();

  const navLinks = (
    <>
      <Link to="/login" className="text-[#475467] font-semibold text-sm sm:text-base lg:text-lg px-3 py-1 md:px-0 md:py-0">
        Sign in
      </Link>
      <Link
        to="/signup"
        className="bg-[#11860F] text-white px-4 lg:px-5 py-1.5 sm:py-2 rounded-lg font-semibold text-sm sm:text-base lg:text-lg hover:bg-[#0c670b] transition-colors"
      >
        Get Started
      </Link>
    </>
  );

  return (
    <div className="w-full min-h-screen flex flex-col bg-white">
      <header className="flex items-center justify-between px-4 sm:px-6 lg:px-10 py-4 lg:py-5">
        <div className="flex items-center gap-2">
          <img src={StateLogo} alt="State Logo" className="w-8 h-8 sm:w-10 sm:h-10" />
          <span className="font-semibold text-sm sm:text-base lg:text-lg text-[#475467]">
            Obafemi Owode Local Government
          </span>
        </div>

        <nav className="hidden md:flex items-center gap-4" aria-label="Main">
          {navLinks}
        </nav>

        <button
          type="button"
          className="md:hidden"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-controls="home-menu"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
        >
          {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </header>

      {menuOpen && (
        <nav id="home-menu" className="md:hidden flex flex-col items-center gap-3 py-3 bg-gray-50" aria-label="Main">
          {navLinks}
        </nav>
      )}

      <main className="flex flex-col xl:flex-row flex-1 px-4 sm:px-8 lg:px-12 py-6 lg:py-10 gap-8 xl:gap-0">
        <div className="flex-1 flex flex-col justify-center items-center xl:items-start text-center xl:text-left">
          <Link
            to="/signup"
            className="bg-[#E3F2E7] text-green-700 px-2 sm:px-3 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm mb-3"
          >
            <span className="bg-white text-[#11860F] px-2 py-0.5 rounded-full font-bold">New!</span>
            <span className="font-bold ml-1">Apply for Obafemi Owode Local Government Certificates of Origin →</span>
          </Link>

          <h1 className="text-[1.75rem] sm:text-[2.125rem] md:text-[2.625rem] lg:text-[3.375rem] font-bold leading-tight">
            Apply for Obafemi Owode <br />
            Local Government <br />
            Certificates of Origin <br />
            <span className="text-[#11860F]">Easily</span>
          </h1>

          <p className="text-[#475467] font-semibold text-sm sm:text-base lg:text-lg mt-4">
            Obtain your <strong>Obafemi Owode</strong> Local Government <br className="hidden sm:block" />
            Certificate of Origin with few clicks.
          </p>

          <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 mt-6 justify-center xl:justify-start items-center">
            <Link to="/signup" className={SECONDARY_BUTTON}>
              Apply for Certificate
            </Link>
            <Link to="/certificate-verify" className={PRIMARY_BUTTON}>
              Verify Certificate
            </Link>
          </div>
        </div>

        <div className="flex-1 relative flex justify-center items-center min-h-[400px] sm:min-h-[500px] xl:min-h-0">
          <img src={NigerianMap} alt="Map of Nigeria" className="w-[85%] sm:w-[75%] xl:w-[70%] relative z-0" />
          <img src={OgunMap} alt="Map of Ogun State" className="w-[70%] sm:w-[60%] xl:w-[55%] absolute z-10" />

          {FLOATING_CARDS.map((card) => (
            <div key={card.alt} className={`absolute z-20 ${card.position}`}>
              <motion.img
                src={card.src}
                alt={card.alt}
                className={`${card.size} h-auto drop-shadow-lg`}
                animate={reduceMotion ? undefined : { y: [0, card.rise, 0] }}
                transition={{ duration: card.duration, repeat: Infinity, ease: "easeInOut" }}
              />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
};

export default Hero;
