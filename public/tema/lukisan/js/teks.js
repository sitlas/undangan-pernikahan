/* Tulisan undangan dari Google Sheet (ADR-007).
   data.js = isi bawaan. Sheet (tab "Teks") boleh menimpa kunci yang sudah ada di data.js,
   lewat halaman /edit. Skrip biasa (bukan modul) supaya halaman bisa memakainya sebelum menggambar. */
(function (g) {
  'use strict';
  const TIDAK_DIEDIT = ['slug', 'sheetUrl'];
  const MAKS = 2000;
  const CACHE = 'teks-undangan:';

  /** {akad:{jam:'..'}, rekening:[{bank:'..'}]} -> {'akad.jam':'..','rekening.0.bank':'..'} */
  function flatten(data, pre, out) {
    out = out || {};
    for (const k of Object.keys(data)) {
      if (!pre && TIDAK_DIEDIT.includes(k)) continue;
      const key = pre ? pre + '.' + k : k, v = data[k];
      if (v && typeof v === 'object') flatten(v, key, out);
      else if (typeof v === 'string') out[key] = v;
    }
    return out;
  }

  const angka = (v, n) => { const a = String(v).split(',').map(Number); return a.length === n && a.every(Number.isFinite) ? a : null; };
  /** "x,y,w,h" (pecahan 0–1 dari gambar) → {x,y,w,h}; null bila tidak sah. */
  function kamera(v) {
    const a = angka(v, 4); if (!a) return null;
    const [x, y, w, h] = a;
    if (x < 0 || x > 1 || y < 0 || y > 1 || w < 0.02 || w > 1 || h < 0.02 || h > 1) return null;
    return { x, y, w, h };
  }
  /** "x,y" (persen layar) → {x,y}; null bila tidak sah. */
  function posisi(v) {
    const a = angka(v, 2); if (!a) return null;
    const [x, y] = a;
    return x < 0 || x > 100 || y < 0 || y > 100 ? null : { x, y };
  }

  const sah = (key, v) => {
    if (typeof v !== 'string' || v.length > MAKS) return false;
    if (key === 'mulai') return !Number.isNaN(new Date(v).getTime());
    if (key === 'musik') return v === '' || /^https:\/\/[^\s"'<>]+$/.test(v) || /^musik\/[\w.-]+\.(mp3|m4a|ogg)$/.test(v);
    if (key === 'hashtagDi') return v === 'penutup' || v === 'pertama' || v === 'keduanya';
    if (key === 'hashtag') return v.length <= 160 && !/[\r\n]/.test(v);
    if (/^gambar\.dari\./.test(key)) return v === '' || /^([02-9]|1[01])$/.test(v);
    if (/^galeri\.\d+$/.test(key)) return v === '' || /^https:\/\/[^\s"'<>]+$/.test(v) || /^img\/[\w.-]+\.(jpe?g|png|webp)$/.test(v);
    if (/^gambar\./.test(key)) return v === '' || /^https:\/\/[^\s"'<>]+$/.test(v) || /^img\/[\w.-]+\.(jpe?g|png|webp|svg)$/.test(v);
    if (/^kamera\./.test(key)) return v === '' || kamera(v) !== null;
    if (/^posisi\./.test(key)) return v === '' || posisi(v) !== null;
    return true;
  };

  /** Timpa DATA dengan isi Sheet; hanya kunci yang sudah ada & bertipe teks. Kembalikan jumlah yang berubah. */
  function apply(data, teks) {
    if (!teks || typeof teks !== 'object') return 0;
    const ada = flatten(data);
    let n = 0;
    for (const [key, v] of Object.entries(teks)) {
      if (!(key in ada) || !sah(key, v) || ada[key] === v) continue;
      const parts = key.split('.');
      let o = data;
      for (let i = 0; i < parts.length - 1; i++) o = o[parts[i]];
      o[parts[parts.length - 1]] = v;
      n++;
    }
    return n;
  }

  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* mode privat */ } }
  };

  /** Isi terakhir dari Sheet yang tersimpan di perangkat: dipakai seketika saat halaman dibuka. */
  function applyCached(data) { return apply(data, store.get(CACHE + data.slug)); }

  /** Ambil isi terbaru dari Sheet. Kembalikan jumlah yang berubah (0 bila sama/gagal). */
  async function fetchLive(data, timeoutMs) {
    if (!data.sheetUrl) return 0;
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    const t = ctl && setTimeout(() => ctl.abort(), timeoutMs || 8000);
    try {
      const r = await fetch(data.sheetUrl + '?action=teks', { signal: ctl && ctl.signal });
      const j = await r.json();
      if (!j || !j.ok) return 0;
      store.set(CACHE + data.slug, j.teks);
      return apply(data, j.teks);
    } catch (e) { return 0; } finally { if (t) clearTimeout(t); }
  }

  /** Nama & alamat tamu dari tab "Daftar Tamu" untuk link ?g=ID. Salinan terakhir dipakai dulu. */
  function tamuCached(data, g) { return g ? store.get(CACHE + data.slug + ':g:' + g) : null; }
  async function fetchTamu(data, g, timeoutMs) {
    if (!data.sheetUrl || !/^[A-Za-z0-9_-]{1,40}$/.test(g || '')) return null;
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    const t = ctl && setTimeout(() => ctl.abort(), timeoutMs || 8000);
    try {
      const r = await fetch(data.sheetUrl + '?action=tamu&g=' + encodeURIComponent(g), { signal: ctl && ctl.signal });
      const j = await r.json();
      if (!j || !j.ok || typeof j.nama !== 'string' || !j.nama) return null;
      const v = { nama: j.nama.slice(0, 60), alamat: typeof j.alamat === 'string' ? j.alamat.slice(0, 80) : '' };
      store.set(CACHE + data.slug + ':g:' + g, v);
      return v;
    } catch (e) { return null; } finally { if (t) clearTimeout(t); }
  }

  g.TEKS = { flatten, apply, applyCached, fetchLive, tamuCached, fetchTamu, kamera, posisi, MAKS };
})(typeof window !== 'undefined' ? window : globalThis);
