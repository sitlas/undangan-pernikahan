// Unggah media ke Google Drive milik pasangan (ADR-013 K2–K3).
// Izin yang diminta hanya drive.file: aplikasi hanya bisa melihat berkas yang ia buat sendiri,
// bukan isi Drive lainnya. Token tidak disimpan di mana pun selain memori tab ini.
import { auth } from "./firebase.js";
import { GoogleAuthProvider, reauthenticateWithPopup } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const SCOPE = "https://www.googleapis.com/auth/drive.file";
const API = "https://www.googleapis.com/drive/v3";
const UPLOAD = "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name";
let token = null, tokenUntil = 0;
const folders = {};

export class DriveError extends Error {}

async function getToken() {
  if (token && Date.now() < tokenUntil) return token;
  const user = auth.currentUser;
  if (!user) throw new DriveError("Masuk dulu dengan Google.");
  const provider = new GoogleAuthProvider();
  provider.addScope(SCOPE);
  provider.setCustomParameters({ login_hint: user.email || "" });
  let res;
  try {
    res = await reauthenticateWithPopup(user, provider);
  } catch (err) {
    const map = {
      "auth/popup-closed-by-user": "Jendela izin Google ditutup sebelum selesai.",
      "auth/popup-blocked": "Browser memblokir jendela izin. Izinkan pop-up untuk situs ini.",
      "auth/user-mismatch": "Pilih akun Google yang sama dengan akun dashboard ini."
    };
    throw new DriveError(map[err.code] || `Izin Google Drive belum diberikan (${err.code || err.message}).`);
  }
  const cred = GoogleAuthProvider.credentialFromResult(res);
  if (!cred?.accessToken) throw new DriveError("Google tidak memberi izin Drive. Coba lagi dan centang izin Google Drive.");
  token = cred.accessToken;
  tokenUntil = Date.now() + 50 * 60 * 1000;   // token Google berlaku ±60 menit
  return token;
}

async function call(url, opts = {}) {
  const t = await getToken();
  const res = await fetch(url, { ...opts, headers: { Authorization: `Bearer ${t}`, ...(opts.headers || {}) } });
  if (res.status === 401) { token = null; throw new DriveError("Izin Google Drive kedaluwarsa. Coba unggah lagi."); }
  if (res.status === 403) {
    const body = await res.json().catch(() => ({}));
    const reason = body?.error?.errors?.[0]?.reason || "";
    throw new DriveError(reason === "storageQuotaExceeded"
      ? "Ruang Google Drive Anda penuh."
      : reason === "accessNotConfigured"
        ? "Google Drive API belum diaktifkan oleh pengelola platform."
        : "Google Drive menolak permintaan ini.");
  }
  if (!res.ok) throw new DriveError(`Google Drive belum bisa dihubungi (${res.status}).`);
  return res.json();
}

// Satu folder per undangan di Drive pasangan: "SaraInvitation – {slug}".
async function folderFor(slug) {
  if (folders[slug]) return folders[slug];
  const name = `SaraInvitation – ${slug}`;
  const q = encodeURIComponent(`name = '${name.replace(/'/g, "\\'")}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`);
  const found = await call(`${API}/files?q=${q}&fields=files(id)&spaces=drive`);
  if (found.files?.length) return (folders[slug] = found.files[0].id);
  const made = await call(`${API}/files?fields=id`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, mimeType: "application/vnd.google-apps.folder" })
  });
  return (folders[slug] = made.id);
}

// Unggah satu berkas, lalu buka aksesnya untuk "siapa saja yang punya link" (dibutuhkan tamu).
export async function uploadToDrive(blob, name, slug) {
  const parent = await folderFor(slug);
  const meta = { name, parents: [parent] };
  const body = new FormData();
  body.append("metadata", new Blob([JSON.stringify(meta)], { type: "application/json" }));
  body.append("file", blob, name);
  const file = await call(UPLOAD, { method: "POST", body });
  await call(`${API}/files/${file.id}/permissions?fields=id`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role: "reader", type: "anyone" })
  });
  return file.id;
}

// Foto dikecilkan di browser sebelum diunggah: sisi terpanjang 1600 px, JPEG 82%.
export async function compressImage(file, max = 1600, quality = 0.82) {
  if (!file.type.startsWith("image/")) throw new DriveError(`${file.name} bukan berkas gambar.`);
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) throw new DriveError(`${file.name} tidak bisa dibaca sebagai gambar.`);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
  canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close?.();
  return new Promise((res, rej) => canvas.toBlob(b => b ? res(b) : rej(new DriveError("Gagal mengecilkan foto.")), "image/jpeg", quality));
}
