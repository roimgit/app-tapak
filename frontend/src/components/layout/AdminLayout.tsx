import { Outlet } from "react-router-dom";
import AdminLayoutShell from "@/components/admin/AdminLayoutShell";

export default function AdminLayout() {
  return (
    <AdminLayoutShell>
      <Outlet />
    </AdminLayoutShell>
  );
}
