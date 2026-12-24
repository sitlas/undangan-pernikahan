// Bentuk data RSVP & ucapan yang dikirim ke Firestore platform (ADR-002).
// Fungsi murni tanpa Firebase supaya bisa diuji di Node (tests/payload.test.mjs).
// Harus selalu cocok dengan validRsvp()/validWish() di firestore.rules repo undangan-pernikahan.

export const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$/;
export const GUEST_RE = /^[A-Za-z0-9_-]{1,40}$/;
export const MAX_PAX = 10;

export const cleanText = (s, max) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, max);

/** Data tamu dari link personal: ?to=Nama&g=idTamu (ADR-004 platform). */
export function guestFromQuery(search) {
  const q = new URLSearchParams(search || "");
  const to = cleanText(q.get("to"), 60);
  const g = q.get("g") || "";
  return { to, guestId: GUEST_RE.test(g) ? g : "" };
}

/** Isi dokumen invitations/{slug}/rsvp/{id}, tanpa createdAt (diisi serverTimestamp oleh pemanggil). */
export function rsvpPayload({ name, hadir, pax, guestId }) {
  const n = cleanText(name, 60);
  if (!n) throw new Error("nama kosong");
  const p = hadir ? Math.min(MAX_PAX, Math.max(1, Math.trunc(Number(pax) || 1))) : 0;
  const d = { name: n, attendance: hadir ? "hadir" : "tidak", pax: p };
  if (guestId) {
    if (!GUEST_RE.test(guestId)) throw new Error("guestId tidak valid");
    d.guestId = guestId;
  }
  return d;
}

/** Id dokumen RSVP: g_<guestId> untuk link personal (boleh ditimpa), null = id acak. */
export const rsvpDocId = guestId => (guestId ? `g_${guestId}` : null);

/** Isi dokumen invitations/{slug}/wishes/{id}, tanpa createdAt. Null bila ucapan kosong. */
export function wishPayload({ name, message }) {
  const n = cleanText(name, 60);
  const m = String(message ?? "").trim().slice(0, 500);
  if (!n || !m) return null;
  return { name: n, message: m };
}
