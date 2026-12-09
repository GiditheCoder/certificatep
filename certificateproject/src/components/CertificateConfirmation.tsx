import { useLocation, useParams } from "react-router-dom";

/** Confirmation that a certificate reference is genuine; an optional message can come from route state. */
const CertificateConfirmation = () => {
  const { ref } = useParams();
  const message = (useLocation().state as { message?: string } | null)?.message;

  return (
    <main className="flex flex-col items-center justify-center min-h-screen bg-gray-100 text-center px-4">
      <section className="bg-white shadow-lg rounded-2xl p-8 max-w-lg">
        <h1 className="text-2xl font-bold text-green-600 mb-4">✅ Certificate Verified</h1>
        <p className="text-gray-700 text-lg mb-2">
          {message || "This is to certify that this certificate is from the Ogun State Local Government."}
        </p>
        <p className="text-gray-500 mt-4">
          <strong>Reference ID:</strong> {ref}
        </p>
      </section>
    </main>
  );
};

export default CertificateConfirmation;
