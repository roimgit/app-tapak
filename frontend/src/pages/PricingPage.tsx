import PricingSection from "@/components/paket-iklan/PricingSection";
import TrustAndPaymentSection from "@/components/paket-iklan/TrustAndPaymentSection";
import ComparisonDataSection from "@/components/paket-iklan/ComparisonDataSection";
import FaqSection from "@/components/paket-iklan/FaqSection";
import EnterpriseBanner from "@/components/paket-iklan/EnterpriseBanner";

export default function PricingPage() {
  return (
    <div className="py-10 sm:py-16 px-4 sm:px-6 lg:px-8 xl:px-10">
      <div className="w-full max-w-[1440px] mx-auto space-y-16">
        <PricingSection />
        <TrustAndPaymentSection />
        <ComparisonDataSection />
        <FaqSection />
        <EnterpriseBanner />
      </div>
    </div>
  );
}
