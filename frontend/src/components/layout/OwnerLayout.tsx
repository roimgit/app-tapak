import { Outlet } from "react-router-dom";
import OwnerLayoutShell from "@/components/owner/OwnerLayoutShell";

export default function OwnerLayout() {
  return (
    <OwnerLayoutShell>
      <Outlet />
    </OwnerLayoutShell>
  );
}
