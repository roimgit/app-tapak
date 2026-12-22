"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  RefreshCw,
  UserCheck,
  Edit3,
  Check,
} from "lucide-react";
import PaymentChannels from "./PaymentChannels";
import PaymentOrderSummary from "./PaymentOrderSummary";
import PaymentSuccessModal from "./PaymentSuccessModal";
import PaymentCustomerInfoForm from "./PaymentCustomerInfoForm";
import { useAuth } from "@/context/AuthContext";

interface PaymentContainerProps {
  initialPlanId?: string;
  initialBillingMode?: string;
}

interface OrderData {
  orderId: string;
  amount: number;
  paymentMethod: string;
  qrContent?: string;
  qrUrl?: string;
  vaNumber?: string;
  status: string;
}

export default function PaymentContainer({
  initialPlanId = "multi",
  initialBillingMode = "standard",
}: PaymentContainerProps) {
  const navigate = useNavigate();
  const { user, isAuthenticated, checkAuth } = useAuth();
  const [authChecked, setAuthChecked] = useState<boolean>(false);

  const [step, setStep] = useState<"INFO" | "PAYMENT">("INFO");
  const [customerInfo, setCustomerInfo] = useState<{
    name: string;
    phone: string;
    agency?: string;
    notes?: string;
  }>({
    name: "",
    phone: "",
    agency: "",
    notes: "",
  });

  const [planId] = useState(initialPlanId);
  const [billingMode] = useState(initialBillingMode);
  const [selectedChannel, setSelectedChannel] = useState<string>("qris");

  const [orderData, setOrderData] = useState<OrderData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSettled, setIsSettled] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isSuccessModalOpen, setIsSuccessModalOpen] = useState<boolean>(false);

  // Proteksi: Wajib login sebelum melakukan transaksi pembayaran
  useEffect(() => {
    const timer = setTimeout(() => {
      const isAuthed = checkAuth() || isAuthenticated;
      if (!isAuthed) {
        const currentTarget = `/pembayaran?plan=${planId}&billing=${billingMode}`;
        navigate(`/login?redirect=${encodeURIComponent(currentTarget)}`);
      } else {
        setAuthChecked(true);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [checkAuth, isAuthenticated, navigate, planId, billingMode]);

  // Inisialisasi transaksi checkout dengan backend SNAP BI
  const initCheckout = useCallback(
    async (channel: string, customInfo?: { name: string; phone: string; agency?: string }) => {
      setIsLoading(true);
      try {
        const clientEmail = user?.email || "";
        const clientName =
          customInfo?.name ||
          customerInfo.name ||
          user?.name ||
          (user?.email ? user.email.split("@")[0] : "Mitra Tapak.");
        const clientPhone = customInfo?.phone || customerInfo.phone || user?.phone || "";

        const res = await fetch("/api/payment/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            planId,
            billingMode,
            paymentMethod: channel.toUpperCase(),
            customerName: clientName,
            customerPhone: clientPhone,
            agencyName: customInfo?.agency || customerInfo.agency || "",
            userId: clientEmail,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          if (data.success) {
            setOrderData({
              orderId: data.orderId,
              amount: data.amount,
              paymentMethod: data.paymentMethod,
              qrContent: data.qrContent,
              qrUrl: data.qrUrl,
              vaNumber: data.vaNumber,
              status: data.status,
            });
          }
        }
      } catch (err) {
        console.error("Failed to initialize checkout:", err);
      } finally {
        setIsLoading(false);
      }
    },
    [planId, billingMode, user, customerInfo]
  );

  // Handler langkah 1: simpan data informasi pemilik dan langsung siapkan transaksi pembayaran
  const handleProceedToPayment = async (data: {
    name: string;
    phone: string;
    agency?: string;
    notes?: string;
  }) => {
    setCustomerInfo(data);
    await initCheckout(selectedChannel, data);
    setStep("PAYMENT");
  };

  // Re-fetch checkout jika pengguna mengganti metode pembayaran di langkah 2
  const handleChannelChange = (channel: string) => {
    setSelectedChannel(channel);
    initCheckout(channel);
  };

  // Polling status transaksi pembayaran ke server setiap 3 detik
  useEffect(() => {
    if (!orderData?.orderId || isSettled || step !== "PAYMENT") return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/payment/status?orderId=${orderData.orderId}`, {
          credentials: "include",
        });
        if (res.ok) {
          const data = await res.json();
          if (data.status === "SETTLED") {
            setIsSettled(true);
            setStatusMessage("Pembayaran Terverifikasi! Kuota Lapak Berhasil Aktif!");
            clearInterval(interval);
            setIsSuccessModalOpen(true);
          }
        }
      } catch (err) {
        console.error("Error polling payment status:", err);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [orderData?.orderId, isSettled, step]);

  // Handler simulasi bayar lunas instan untuk sandbox
  const handleSimulateSuccess = async () => {
    if (!orderData?.orderId) return;
    try {
      const res = await fetch("/api/payment/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ orderId: orderData.orderId }),
      });

      if (res.ok) {
        setIsSettled(true);
        setStatusMessage("Pembayaran Terverifikasi! Kuota Lapak Berhasil Aktif!");
        setIsSuccessModalOpen(true);
      }
    } catch (err) {
      console.error("Simulation error:", err);
    }
  };

  if (!authChecked && !isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-white rounded-[18px] border border-slate-200/80 shadow-2xs gap-3">
        <RefreshCw className="w-6 h-6 animate-spin text-[#3D77EE]" />
        <span className="text-xs font-semibold text-slate-500">
          Memeriksa otentikasi akun Anda untuk pembayaran...
        </span>
      </div>
    );
  }

  const currentAmount = orderData?.amount || 220890;
  const currentPlanName =
    planId === "single"
      ? "Single Lapak"
      : planId === "juragan"
      ? "Juragan Properti"
      : "Multi Lapak";
  const currentDuration = billingMode === "hemat" ? "90 Hari (Paket Hemat)" : "60 Hari";
  const currentQuota =
    planId === "single"
      ? "1 Slot Kuota Listing"
      : planId === "juragan"
      ? "15 Slot Kuota Listing"
      : "5 Slot Kuota Listing";

  return (
    <div className="flex flex-col gap-6">
      {/* Stepper Indikator Alur Pembayaran */}
      <div className="p-4 sm:p-5 rounded-[16px] bg-white border border-slate-200 shadow-2xs">
        <div className="grid grid-cols-2 gap-3 relative">
          {/* Step 1 */}
          <div
            className={`flex items-center gap-3 p-3 rounded-[12px] border transition-all ${
              step === "INFO"
                ? "bg-blue-50/70 border-[#3D77EE] ring-1 ring-[#3D77EE]/20"
                : "bg-slate-50 border-slate-200"
            }`}
          >
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${
                step === "PAYMENT"
                  ? "bg-emerald-600 text-white"
                  : "bg-[#3D77EE] text-white"
              }`}
            >
              {step === "PAYMENT" ? <Check className="w-4 h-4" /> : "1"}
            </div>
            <div className="min-w-0">
              <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                Langkah 1
              </span>
              <span className="text-xs sm:text-sm font-bold text-[#111827] truncate block">
                Lengkapi Data Informasi
              </span>
            </div>
          </div>

          {/* Step 2 */}
          <div
            className={`flex items-center gap-3 p-3 rounded-[12px] border transition-all ${
              step === "PAYMENT"
                ? "bg-blue-50/70 border-[#3D77EE] ring-1 ring-[#3D77EE]/20"
                : "bg-slate-50 border-slate-200 opacity-60"
            }`}
          >
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black shrink-0 ${
                step === "PAYMENT" ? "bg-[#3D77EE] text-white" : "bg-slate-300 text-slate-700"
              }`}
            >
              2
            </div>
            <div className="min-w-0">
              <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                Langkah 2
              </span>
              <span className="text-xs sm:text-sm font-bold text-[#111827] truncate block">
                Pilih Metode &amp; Bayar
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Banner Sukses Polling */}
      {statusMessage && (
        <div className="p-4 rounded-[14px] bg-emerald-600 text-white shadow-lg flex items-center justify-between gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-6 h-6 text-white shrink-0" />
            <div>
              <h4 className="text-sm font-bold">{statusMessage}</h4>
              <p className="text-xs text-emerald-100">
                Transaksi Anda telah terverifikasi secara otomatis. Kuota sewa lapak Anda langsung aktif.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsSuccessModalOpen(true)}
            className="px-3 py-1.5 bg-white text-emerald-700 hover:bg-emerald-50 rounded-[8px] text-xs font-bold transition-colors cursor-pointer shrink-0"
          >
            Lihat Faktur
          </button>
        </div>
      )}

      {/* Main Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Kolom Kiri: Form Informasi (Step 1) ATAU Kanal Pembayaran (Step 2) */}
        <div className="lg:col-span-7 space-y-4">
          {step === "INFO" ? (
            <PaymentCustomerInfoForm
              planId={planId}
              billingMode={billingMode}
              initialName={customerInfo.name || user?.name || ""}
              initialPhone={customerInfo.phone || user?.phone || ""}
              initialEmail={user?.email || "mitra@tapak.id"}
              isLoading={isLoading}
              onProceed={handleProceedToPayment}
            />
          ) : (
            <>
              {/* Rincian Data Kontak Terkonfirmasi di Step 2 */}
              <div className="p-4 rounded-[14px] bg-white border border-slate-200 shadow-2xs flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-blue-50 text-[#3D77EE] flex items-center justify-center shrink-0">
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                      Penanggung Jawab Listing
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-[#111827]">
                      {customerInfo.name || user?.name || "Mitra Tapak"} • {customerInfo.phone || user?.phone}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setStep("INFO")}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#111827] transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-slate-500" />
                  <span>Ubah Data</span>
                </button>
              </div>

              {/* Komponen Kanal Pembayaran SNAP BI */}
              <PaymentChannels
                amount={currentAmount}
                orderId={orderData?.orderId}
                qrContent={orderData?.qrContent}
                vaNumber={orderData?.vaNumber}
                selectedChannel={selectedChannel}
                onSelectChannel={handleChannelChange}
                onCheckStatus={() => {
                  if (orderData?.orderId) {
                    fetch(`/api/payment/status?orderId=${orderData.orderId}`, {
                      credentials: "include",
                    })
                      .then((res) => res.json())
                      .then((data) => {
                        if (data.status === "SETTLED") {
                          setIsSettled(true);
                          setIsSuccessModalOpen(true);
                        } else {
                          alert(
                            `Status pembayaran saat ini: ${data.status || "PENDING"}. Menunggu verifikasi dari bank/e-wallet.`
                          );
                        }
                      });
                  }
                }}
                onSimulateSuccess={handleSimulateSuccess}
                isLoading={isLoading}
              />
            </>
          )}
        </div>

        {/* Kolom Kanan: Rincian Pesanan (5 cols) */}
        <div className="lg:col-span-5">
          <PaymentOrderSummary planId={planId} billingMode={billingMode} />
        </div>
      </div>

      {/* Modal Faktur Sukses Pembayaran Berhasil */}
      <PaymentSuccessModal
        isOpen={isSuccessModalOpen}
        onClose={() => setIsSuccessModalOpen(false)}
        orderId={orderData?.orderId}
        planName={currentPlanName}
        totalAmount={currentAmount}
        durationText={currentDuration}
        quotaText={currentQuota}
      />
    </div>
  );
}
