import { Outlet, useLocation } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
import DynamicFavicon from "./DynamicFavicon";

export default function MainLayout() {
  const location = useLocation();
  const isExplore = location.pathname.startsWith("/explore");
  const isAuthPage =
    location.pathname.startsWith("/login") ||
    location.pathname.startsWith("/register") ||
    location.pathname.startsWith("/reset-password");
  const isDashboard =
    location.pathname.startsWith("/owner") ||
    location.pathname.startsWith("/admin");

  return (
    <div
      className={`flex flex-col bg-[#F3F6FB] text-[#111827] ${
        isExplore ? "h-screen overflow-hidden" : "min-h-screen"
      }`}
    >
      <DynamicFavicon />
      
      {/* Hide default Navbar on dashboard pages (which have their own dedicated sidebar/header) */}
      {!isDashboard && <Navbar />}

      <main
        className={`flex-1 flex flex-col ${
          isExplore ? "min-h-0 overflow-hidden" : ""
        }`}
      >
        <Outlet />
      </main>

      {/* Show footer on standard public pages */}
      {!isExplore && !isDashboard && !isAuthPage && <Footer />}
    </div>
  );
}
