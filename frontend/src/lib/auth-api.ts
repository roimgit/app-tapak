export async function verifyEmailCodeApi(email: string, code: string): Promise<void> {
  const res = await fetch("/api/auth/verify-code", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, code }),
  });
  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || "Kode verifikasi tidak valid.");
  }
}

export async function resetPasswordApi(payload: {
  token?: string;
  code?: string;
  email: string;
  newPassword: string;
}): Promise<void> {
  const res = await fetch("/api/auth/reset-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Gagal mengatur ulang kata sandi.");
  }
}
