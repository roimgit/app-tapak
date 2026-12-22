import { useSearchParams } from "react-router-dom";
import PaymentHeader from "@/components/pembayaran/PaymentHeader";
import PaymentBreadcrumbAndTimer from "@/components/pembayaran/PaymentBreadcrumbAndTimer";
import PaymentContainer from "@/components/pembayaran/PaymentContainer";
import PaymentFooter from "@/components/pembayaran/PaymentFooter";

export default function PaymentPage() {
  const [searchParams] = useSearchParams();
  const planId = searchParams.get("plan") || "multi";
  const billingMode = searchParams.get("billing") || "standard";

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6FB] text-[#111827]">
      <PaymentHeader />
      <main className="w-full pt-20 sm:pt-24 bg-[#F3F6FB] flex-1 pb-16">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <PaymentBreadcrumbAndTimer />
          <PaymentContainer
            initialPlanId={planId}
            initialBillingMode={billingMode}
          />
        </div>
      </main>
      <PaymentFooter />
    </div>
  );
}
