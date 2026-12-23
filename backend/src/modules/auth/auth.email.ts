export interface EmailDeliveryResult {
  delivered: boolean;
  notice?: string;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildAuthEmailLayout(params: {
  heading: string;
  greetingName: string;
  bodyText: string;
  otpCode: string;
  ctaLabel: string;
  ctaUrl: string;
  footerNote: string;
}): string {
  return `
    <div style="font-family: Inter, Arial, sans-serif; background:#F3F6FB; padding:32px 16px; color:#111827;">
      <div style="max-width:520px; margin:0 auto; background:#FFFFFF; border:1px solid #E2E8F0; border-radius:18px; padding:28px;">
        <div style="font-size:22px; font-weight:900; margin-bottom:20px;">
          Tapak<span style="color:#3D77EE;">.</span>
        </div>
        <h1 style="font-size:18px; font-weight:800; margin:0 0 12px 0;">${escapeHtml(params.heading)}</h1>
        <p style="font-size:14px; line-height:1.6; color:#374151; margin:0 0 12px 0;">
          Halo ${escapeHtml(params.greetingName)},
        </p>
        <p style="font-size:14px; line-height:1.6; color:#374151; margin:0 0 18px 0;">
          ${escapeHtml(params.bodyText)}
        </p>
        <div style="background:#F3F6FB; border:1px solid #E2E8F0; border-radius:12px; padding:16px; text-align:center; margin:0 0 18px 0;">
          <div style="font-size:11px; font-weight:700; color:#687280; text-transform:uppercase; letter-spacing:1px; margin-bottom:6px;">
            Kode Verifikasi 6 Digit
          </div>
          <div style="font-size:30px; font-weight:900; letter-spacing:8px; color:#111827; font-family:monospace;">
            ${escapeHtml(params.otpCode)}
          </div>
        </div>
        <p style="font-size:12px; line-height:1.5; color:#687280; margin:0 0 12px 0;">
          Masukkan kode 6 digit di atas pada halaman Tapak, atau gunakan tombol alternatif berikut:
        </p>
        <a href="${escapeHtml(params.ctaUrl)}" clicktracking="off" style="display:inline-block; background:#3D77EE; color:#FFFFFF; text-decoration:none; font-weight:700; font-size:13px; padding:10px 18px; border-radius:10px;">
          ${escapeHtml(params.ctaLabel)}
        </a>
        <p style="font-size:12px; line-height:1.6; color:#687280; margin:20px 0 0 0;">
          ${escapeHtml(params.footerNote)}
        </p>
      </div>
    </div>
  `;
}

async function sendViaResend(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<EmailDeliveryResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim() || "Tapak. <onboarding@resend.dev>";

  if (!apiKey) {
    return {
      delivered: false,
      notice: "RESEND_API_KEY belum dikonfigurasi di server. Gunakan tautan aktivasi lokal.",
    };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(10000),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        html: params.html,
        text: params.text,
      }),
    });

    if (res.ok) {
      return { delivered: true };
    }

    const errPayload = (await res.json().catch(() => ({}))) as { message?: string };
    const reason = errPayload?.message || `HTTP ${res.status}`;
    console.warn(`[Resend] Pengiriman ke ${params.to} ditolak: ${reason}`);

    const isSandboxBlock = res.status === 403 || /testing emails|verify a domain/i.test(reason);
    return {
      delivered: false,
      notice: isSandboxBlock
        ? "Resend masih dalam mode sandbox (hanya mengirim ke email pemilik akun Resend). Gunakan tautan aktivasi langsung di bawah untuk pengujian."
        : "Email belum dapat dikirim oleh layanan Resend saat ini. Gunakan tautan di bawah untuk melanjutkan.",
    };
  } catch (err) {
    console.warn("[Resend] Gagal terhubung ke API Resend:", err instanceof Error ? err.message : err);
    return {
      delivered: false,
      notice: "Layanan email sedang tidak terjangkau. Gunakan tautan di bawah untuk melanjutkan.",
    };
  }
}

export async function sendVerificationEmail(params: {
  to: string;
  name: string;
  otpCode: string;
  verificationUrl: string;
}): Promise<EmailDeliveryResult> {
  const html = buildAuthEmailLayout({
    heading: "Verifikasi Alamat Email Anda",
    greetingName: params.name,
    bodyText:
      "Terima kasih telah mendaftar di Tapak. Masukkan kode verifikasi 6 digit berikut pada halaman pendaftaran atau login untuk mengaktifkan akun Anda:",
    otpCode: params.otpCode,
    ctaLabel: "Verifikasi Email Saya",
    ctaUrl: params.verificationUrl,
    footerNote:
      "Kode berlaku selama 15 menit (tautan berlaku 24 jam). Abaikan email ini jika Anda tidak mendaftar di Tapak.",
  });

  const text = `Halo ${params.name},\n\nKode verifikasi akun Tapak. Anda adalah: ${params.otpCode}\n\nMasukkan kode 6 digit ini di halaman Tapak. Kode berlaku selama 15 menit.`;

  return sendViaResend({
    to: params.to,
    subject: `Kode Verifikasi Tapak.: ${params.otpCode}`,
    html,
    text,
  });
}

export async function sendPasswordResetEmail(params: {
  to: string;
  name: string;
  otpCode: string;
  resetUrl: string;
}): Promise<EmailDeliveryResult> {
  const html = buildAuthEmailLayout({
    heading: "Atur Ulang Kata Sandi",
    greetingName: params.name,
    bodyText:
      "Kami menerima permintaan untuk mengatur ulang kata sandi akun Tapak. Anda. Masukkan kode 6 digit berikut pada halaman reset kata sandi:",
    otpCode: params.otpCode,
    ctaLabel: "Buat Kata Sandi Baru",
    ctaUrl: params.resetUrl,
    footerNote:
      "Kode berlaku selama 15 menit dan hanya dapat digunakan satu kali. Abaikan email ini jika Anda tidak meminta reset kata sandi.",
  });

  const text = `Halo ${params.name},\n\nKode reset kata sandi Tapak. Anda adalah: ${params.otpCode}\n\nMasukkan kode 6 digit ini di halaman reset kata sandi Tapak. Kode berlaku selama 15 menit.`;

  return sendViaResend({
    to: params.to,
    subject: `Kode Reset Kata Sandi Tapak.: ${params.otpCode}`,
    html,
    text,
  });
}
