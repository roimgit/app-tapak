import { prisma } from "../../config/prisma";
import { DEFAULT_PACKAGE_PLANS } from "../../config/defaults";
import { SessionUser } from "../auth/auth.session";

async function findPackagePlan(planId: string) {
  const dbPlan = await prisma.packagePlan.findUnique({ where: { id: planId } });
  if (dbPlan) return dbPlan;
  const fallback = DEFAULT_PACKAGE_PLANS.find((p) => p.id === planId);
  if (fallback) return fallback;
  throw Object.assign(new Error("Paket langganan tidak ditemukan."), { status: 404 });
}

export async function checkoutPaymentService(
  user: SessionUser,
  input: { planId: string; billingMode: string; paymentMethod: string }
) {
  const plan = await findPackagePlan(input.planId);
  const isHemat = input.billingMode === "hemat";
  const basePrice = isHemat ? plan.discount_price : plan.standard_price;
  const tax = Math.round(basePrice * 0.11);
  const amount = basePrice + tax;

  const orderId = `TPK-SUB-${Date.now().toString().slice(-6)}${Math.floor(10 + Math.random() * 89)}`;
  const method = input.paymentMethod.toUpperCase();
  const isQr = method === "QRIS" || method === "GOPAY" || method === "SHOPEEPAY";
  const qrContent = isQr
    ? `00020101021226590013ID.TAPAK.PAY0118936005030000089824520454995303360540${amount}5802ID5912TAPAK PROPERTI6007JAKARTA62150111${orderId}6304`
    : null;
  const vaNumber = !isQr ? `8808${Math.floor(1000000000 + Math.random() * 8999999999)}` : null;

  const payment = await prisma.payment.create({
    data: {
      user_id: user.id,
      order_id: orderId,
      amount,
      payment_method: method,
      reference_no: `${plan.id}:${isHemat ? "hemat" : "standard"}`,
      qr_content: qrContent,
      va_number: vaNumber,
      status: "PENDING",
    },
  });

  return {
    orderId: payment.order_id,
    amount: Number(payment.amount),
    paymentMethod: payment.payment_method,
    qrContent: payment.qr_content ?? undefined,
    vaNumber: payment.va_number ?? undefined,
    status: payment.status,
  };
}

export async function getPaymentStatusService(orderId: string, user: SessionUser) {
  const payment = await prisma.payment.findUnique({ where: { order_id: orderId } });
  if (!payment || (payment.user_id && payment.user_id !== user.id)) {
    throw Object.assign(new Error("Transaksi pembayaran tidak ditemukan."), { status: 404 });
  }
  return {
    orderId: payment.order_id,
    amount: Number(payment.amount),
    paymentMethod: payment.payment_method,
    status: payment.status,
  };
}

export async function settlePaymentService(orderId: string, user: SessionUser) {
  const payment = await prisma.payment.findUnique({ where: { order_id: orderId } });
  if (!payment || (payment.user_id && payment.user_id !== user.id)) {
    throw Object.assign(new Error("Transaksi pembayaran tidak ditemukan."), { status: 404 });
  }
  if (payment.status === "SETTLED") {
    return {
      orderId: payment.order_id,
      amount: Number(payment.amount),
      paymentMethod: payment.payment_method,
      status: payment.status,
    };
  }

  const [planId = "multi", billingMode = "standard"] = (payment.reference_no || "").split(":");
  const plan = await findPackagePlan(planId);
  const days = billingMode === "hemat" ? plan.discount_days : plan.standard_days;
  const now = new Date();
  const endDate = new Date(now.getTime() + days * 86400000);

  return prisma.$transaction(async (tx) => {
    await tx.subscription.updateMany({
      where: { user_id: user.id, is_active: true },
      data: { is_active: false },
    });

    const quotaUsed = await tx.listing.count({
      where: {
        OR: [
          { owner_id: user.id },
          { owner_email: { equals: user.email.toLowerCase(), mode: "insensitive" } },
        ],
      },
    });

    const sub = await tx.subscription.create({
      data: {
        user_id: user.id,
        package_name: plan.name,
        quota_total: plan.quota_listing,
        quota_used: quotaUsed,
        start_date: now,
        end_date: endDate,
        is_active: true,
      },
    });

    const updatedPayment = await tx.payment.update({
      where: { id: payment.id },
      data: { status: "SETTLED", subscription_id: sub.id },
    });

    return {
      orderId: updatedPayment.order_id,
      amount: Number(updatedPayment.amount),
      paymentMethod: updatedPayment.payment_method,
      status: updatedPayment.status,
    };
  });
}
