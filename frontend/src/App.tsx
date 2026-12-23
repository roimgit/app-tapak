import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { SiteSettingsProvider } from "@/context/SiteSettingsContext";

// Layouts
import MainLayout from "@/components/layout/MainLayout";
import OwnerLayout from "@/components/layout/OwnerLayout";
import AdminLayout from "@/components/layout/AdminLayout";
import GoogleTranslateWidget from "@/components/layout/GoogleTranslateWidget";

// Public Pages
import HomePage from "@/pages/HomePage";
import MarketplacePage from "@/pages/MarketplacePage";
import ExplorePage from "@/pages/ExplorePage";
import PropertyDetailPage from "@/pages/PropertyDetailPage";
import ArticlesPage from "@/pages/ArticlesPage";
import ArticleDetailPage from "@/pages/ArticleDetailPage";
import AgentPage from "@/pages/AgentPage";
import PricingPage from "@/pages/PricingPage";
import LoginPage from "@/pages/LoginPage";
import RegisterPage from "@/pages/RegisterPage";
import ResetPasswordPage from "@/pages/ResetPasswordPage";
import PaymentPage from "@/pages/PaymentPage";
import SandboxPayPage from "@/pages/SandboxPayPage";
import NotFoundPage from "@/pages/NotFoundPage";

// Owner Studio Pages
import OwnerDashboardPage from "@/pages/owner/OwnerDashboardPage";
import OwnerPropertiesPage from "@/pages/owner/OwnerPropertiesPage";
import OwnerPropertyNewPage from "@/pages/owner/OwnerPropertyNewPage";
import OwnerPropertyEditPage from "@/pages/owner/OwnerPropertyEditPage";
import OwnerAdBookingPage from "@/pages/owner/OwnerAdBookingPage";
import OwnerPackagePricingPage from "@/pages/owner/OwnerPackagePricingPage";
import OwnerLeadsPage from "@/pages/owner/OwnerLeadsPage";
import OwnerVisitsPage from "@/pages/owner/OwnerVisitsPage";
import OwnerProfilePage from "@/pages/owner/OwnerProfilePage";

// Super Admin Studio Pages
import AdminDashboardPage from "@/pages/admin/AdminDashboardPage";
import AdminPropertiesPage from "@/pages/admin/AdminPropertiesPage";
import AdminAdsPage from "@/pages/admin/AdminAdsPage";
import AdminHomeContentPage from "@/pages/admin/AdminHomeContentPage";
import AdminBrandingPage from "@/pages/admin/AdminBrandingPage";
import AdminPackagesPage from "@/pages/admin/AdminPackagesPage";
import AdminSupportPage from "@/pages/admin/AdminSupportPage";
import AdminUsersPage from "@/pages/admin/AdminUsersPage";
import AdminArticlesPage from "@/pages/admin/AdminArticlesPage";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SiteSettingsProvider>
          <LanguageProvider>
            <GoogleTranslateWidget />
            <Routes>
              {/* Public Portal with Global Header & Footer */}
              <Route path="/" element={<MainLayout />}>
                <Route index element={<HomePage />} />
                <Route path="marketplace" element={<MarketplacePage />} />
                <Route path="properti" element={<Navigate to="/marketplace" replace />} />
                <Route path="explore" element={<ExplorePage />} />
                <Route path="property/:slug" element={<PropertyDetailPage />} />
                <Route path="artikel" element={<ArticlesPage />} />
                <Route path="artikel/:slug" element={<ArticleDetailPage />} />
                <Route path="agen/:slug" element={<AgentPage />} />
                <Route path="paket-iklan" element={<PricingPage />} />
              </Route>

              {/* Standalone Authentication & Payment Pages */}
              <Route path="login" element={<LoginPage />} />
              <Route path="masuk" element={<Navigate to="/login" replace />} />
              <Route path="register" element={<RegisterPage />} />
              <Route path="daftar" element={<Navigate to="/register" replace />} />
              <Route path="reset-password" element={<ResetPasswordPage />} />
              <Route path="pembayaran" element={<PaymentPage />} />
              <Route path="sandbox/bayar" element={<SandboxPayPage />} />

              {/* Owner Studio Management Portal */}
              <Route path="owner" element={<OwnerLayout />}>
                <Route index element={<Navigate to="/owner/dashboard" replace />} />
                <Route path="dashboard" element={<OwnerDashboardPage />} />
                <Route path="properti" element={<OwnerPropertiesPage />} />
                <Route path="properties" element={<OwnerPropertiesPage />} />
                <Route path="properti/tambah" element={<OwnerPropertyNewPage />} />
                <Route path="properti/new" element={<OwnerPropertyNewPage />} />
                <Route path="properties/new" element={<OwnerPropertyNewPage />} />
                <Route path="properti/:id/edit" element={<OwnerPropertyEditPage />} />
                <Route path="properties/:id/edit" element={<OwnerPropertyEditPage />} />
                <Route path="iklan" element={<OwnerAdBookingPage />} />
                <Route path="paket-iklan" element={<OwnerPackagePricingPage />} />
                <Route path="pesan" element={<OwnerLeadsPage />} />
                <Route path="kunjungan" element={<OwnerVisitsPage />} />
                <Route path="profil" element={<OwnerProfilePage />} />
              </Route>

              {/* Super Admin Studio Management Portal */}
              <Route path="admin" element={<AdminLayout />}>
                <Route index element={<AdminDashboardPage />} />
                <Route path="dashboard" element={<AdminDashboardPage />} />
                <Route path="properti" element={<AdminPropertiesPage />} />
                <Route path="iklan" element={<AdminAdsPage />} />
                <Route path="beranda" element={<AdminHomeContentPage />} />
                <Route path="branding" element={<AdminBrandingPage />} />
                <Route path="paket-iklan" element={<AdminPackagesPage />} />
                <Route path="kontak" element={<AdminSupportPage />} />
                <Route path="pengguna" element={<AdminUsersPage />} />
                <Route path="artikel" element={<AdminArticlesPage />} />
              </Route>

              {/* 404 Not Found Page */}
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </LanguageProvider>
        </SiteSettingsProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
