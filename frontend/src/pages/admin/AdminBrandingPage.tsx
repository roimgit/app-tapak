import BrandingSettingsClient from "@/components/admin/BrandingSettingsClient";
import DefaultLanguageCard from "@/components/admin/DefaultLanguageCard";

export default function AdminBrandingPage() {
  return (
    <div className="space-y-6">
      <DefaultLanguageCard />
      <BrandingSettingsClient />
    </div>
  );
}
