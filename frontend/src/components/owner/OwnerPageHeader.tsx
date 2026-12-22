import React from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";

interface OwnerPageHeaderProps {
  breadcrumbLabel: string;
  title: string;
  badgeText?: string;
  description: string;
  actions?: React.ReactNode;
}

export default function OwnerPageHeader({
  breadcrumbLabel,
  title,
  badgeText,
  description,
  actions,
}: OwnerPageHeaderProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-1.5 text-xs text-slate-500">
        <Link to="/owner/dashboard" className="hover:text-[#3D77EE] transition-colors">
          Portal Owner
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="font-semibold text-[#111827]">{breadcrumbLabel}</span>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
              {title}
            </h1>
            {badgeText && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-[#3D77EE] border border-blue-100">
                {badgeText}
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-[#687280] max-w-3xl">{description}</p>
        </div>

        {actions && <div className="flex items-center gap-3 self-start lg:self-auto">{actions}</div>}
      </div>
    </div>
  );
}
