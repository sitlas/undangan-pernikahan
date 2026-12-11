// Media undangan (ADR-013): foto & musik di Google Drive pasangan, video di YouTube.
// Dipakai halaman tamu (tampil) dan dashboard (mengisi). Tidak ada panggilan jaringan di sini.

export const MAX_FOTO = 12;
export const MAX_MUSIK_MB = 15;

const DRIVE_ID = /^[A-Za-z0-9_-]{20,80}$/;
const YT_ID = /^[A-Za-z0-9_-]{11}$/;
export const isDriveId = id => typeof id === "string" && DRIVE_ID.test(id);
export const isYouTubeId = id => typeof id === "string" && YT_ID.test(id);

// Link berbagi Drive apa pun → id berkas (atau "" bila tidak dikenali).
export function parseDriveId(input = "") {
  const s = String(input).trim();
  if (isDriveId(s)) return s;
  const m = s.match(/\/file\/d\/([A-Za-z0-9_-]{20,80})/) || s.match(/[?&]id=([A-Za-z0-9_-]{20,80})/) || s.match(/\/d\/([A-Za-z0-9_-]{20,80})/);
  return m ? m[1] : "";
}

// Link YouTube apa pun (watch, youtu.be, shorts, embed, live) → id video 11 karakter.
export function parseYouTubeId(input = "") {
  const s = String(input).trim();
  if (isYouTubeId(s)) return s;
  const m = s.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/);
  return m ? m[1] : "";
}

// Alamat gambar Drive, dicoba berurutan. Google tidak menjamin alamat ini (ADR-013 K4),
// jadi halaman selalu punya cadangan dan tidak rusak bila semuanya gagal.
export function driveImageUrls(id, width = 1200) {
  if (!isDriveId(id)) return [];
  return [
    `https://lh3.googleusercontent.com/d/${id}=w${width}`,
    `https://drive.google.com/thumbnail?id=${id}&sz=w${width}`
  ];
}

export function driveAudioUrls(id) {
  if (!isDriveId(id)) return [];
  return [
    `https://drive.usercontent.google.com/download?id=${id}&export=download`,
    `https://drive.google.com/uc?export=download&id=${id}`
  ];
}

export const youTubeEmbed = id => isYouTubeId(id) ? `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&autoplay=1` : "";
export const youTubeThumb = id => isYouTubeId(id) ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : "";

// Isi dokumen → media yang aman dipakai (id tak valid dibuang).
export function cleanMedia(W = {}) {
  const gallery = (Array.isArray(W.gallery) ? W.gallery : [])
    .filter(g => g && isDriveId(g.id)).slice(0, MAX_FOTO)
    .map(g => ({ id: g.id, caption: typeof g.caption === "string" ? g.caption.slice(0, 80) : "" }));
  const music = W.music && isDriveId(W.music.id) ? { id: W.music.id, name: String(W.music.name || "").slice(0, 100) } : null;
  const video = isYouTubeId(W.video) ? W.video : "";
  return { gallery, music, video };
}
