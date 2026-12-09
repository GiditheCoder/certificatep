import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

const FAQS = [
  {
    question: "What is an LGA Certificate of Origin and why do I need it?",
    answer:
      "LGA Certificate of Origin is an official document issued by your Local Government Area confirming your origin or residency. It is often required for school admissions, job applications, scholarships, and other official verifications.",
  },
  {
    question: "How do I apply for my LGA Certificate of Origin on this platform?",
    answer:
      "Click on 'Apply Now' and fill in your personal details. Make payment and submit your application. You’ll receive a confirmation and can track your application status online.",
  },
  {
    question: "How long does it take to get my certificate after applying?",
    answer:
      "Processing typically takes 3–5 working days, depending on verification. You’ll be notified by email or SMS once your certificate is ready for download or collection.",
  },
  {
    question: "Can I track the progress of my application?",
    answer:
      "Yes. You can easily track your application by entering your Application ID or Email Address on the 'Track Application' page to see the current status.",
  },
] as const;

const HIGHLIGHTED = "bg-[#21A41F] text-white";
const NORMAL = "bg-[#E3F2E780] text-gray-900";

/** FAQ cards; the arrows (or a click) highlight one card at a time. */
const Faq = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const step = (delta: number) => setActiveIndex((index) => (index + delta + FAQS.length) % FAQS.length);

  return (
    <section className="max-w-7xl mx-auto px-6 md:px-12 py-16" aria-labelledby="faq-title">
      <div className="flex flex-col md:flex-row md:items-start md:justify-between md:gap-8 mb-12">
        <h2 id="faq-title" className="text-3xl md:text-4xl font-bold text-gray-900 text-center md:text-left">
          Frequently Asked Questions
        </h2>

        <div className="mt-6 md:mt-0 flex flex-col items-center md:items-start text-center md:text-left">
          <p className="text-gray-600 max-w-md">
            Find answers to common questions about <br /> our{" "}
            <span className="font-semibold text-gray-900">Obafemi Owode LGA Certificate of Origin Platform</span>
          </p>

          <div className="flex justify-center md:justify-start gap-4 mt-4">
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous question"
              className="w-10 h-10 flex items-center justify-center rounded-full border border-gray-300 text-gray-600 hover:bg-gray-100"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next question"
              className="w-10 h-10 flex items-center justify-center rounded-full border border-gray-300 text-gray-600 hover:bg-gray-100"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      <ul className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        {FAQS.map((faq, index) => (
          <li
            key={faq.question}
            onMouseEnter={() => setHoverIndex(index)}
            onMouseLeave={() => setHoverIndex(null)}
            onClick={() => setActiveIndex(index)}
            aria-current={activeIndex === index || undefined}
            className={`rounded-xl p-6 shadow-md cursor-pointer transition-all duration-300 ease-in-out ${
              hoverIndex === index || activeIndex === index ? HIGHLIGHTED : NORMAL
            }`}
          >
            <h3 className="text-lg font-semibold mb-4">{faq.question}</h3>
            <p className="text-sm leading-relaxed">{faq.answer}</p>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default Faq;
