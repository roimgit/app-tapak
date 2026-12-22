import { useEffect } from "react";

interface MarketplaceMobileDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

export default function MarketplaceMobileDrawer({
  isOpen,
  onClose,
  children,
}: MarketplaceMobileDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Filter Properti Marketplace"
      onClick={onClose}
      className="lg:hidden fixed inset-0 z-50 bg-[#111827]/45 flex justify-end"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm h-full overflow-y-auto bg-[#F3F6FB] p-4"
      >
        {children}
      </div>
    </div>
  );
}
