#!/usr/bin/env python3
"""Salin mesin lukisan dari repo motion-web ke tema Lukisan Taman (ADR-015 K3).

Pakai:  python3 tools/salin-mesin-lukisan.py /jalan/ke/motion-web

Menghasilkan ulang public/lukisan.html, public/tema/lukisan/js/{bawaan,teks,payload}.js dari motion-web,
dengan penyesuaian platform yang sama setiap kali: aset & skrip di /tema/lukisan/, tanpa data.js / Sheet /
tamu.js, link peta https dipakai langsung, kait window.__lukisanIsi di akhir isi(), layar memuat.
Gagal (assert) bila bagian mesin yang disesuaikan berubah di motion-web, supaya penyesuaian diperiksa ulang.
"""
import re
import shutil
import sys
from pathlib import Path

SUMBER = Path(sys.argv[1] if len(sys.argv) > 1 else "../motion-web") / "public"
TUJUAN = Path(__file__).resolve().parent.parent / "public"


def ganti(s, a, b, n=1):
    assert s.count(a) == n, f"bagian mesin berubah, periksa penyesuaian: {a[:70]!r} ({s.count(a)}x)"
    return s.replace(a, b)


def halaman():
    s = (SUMBER / "index.html").read_text()
    s = re.sub(r"<script>/\* QR memakai alamat \.firebaseapp\.com.*?</script>\n", "", s, count=1, flags=re.S)
    s, n = re.subn(r"<title>.*?<link rel=\"preload\"", '''<title>Undangan Pernikahan</title>
<!-- Tema Lukisan Taman di platform SaraInvitation (ADR-015). Mesin disalin dari repo motion-web (undangan Sitlas & Erwan)
     dengan tools/salin-mesin-lukisan.py; rujukan ADR-0xx di komentar mesin di bawah adalah ADR motion-web. -->
<meta name="description" content="Undangan pernikahan. Buka untuk detail acara, konfirmasi kehadiran, dan ucapan.">
<meta property="og:title" content="Undangan Pernikahan">
<meta property="og:description" content="Detail acara, konfirmasi kehadiran, dan ucapan.">
<link rel="preload"''', s, count=1, flags=re.S)
    assert n == 1, "kepala halaman berubah"
    s = re.sub(r'<meta name="claude:search"[^\n]*\n', "", s, count=1)
    s = s.replace('"img/scene', '"/tema/lukisan/img/scene').replace("'img/scene", "'/tema/lukisan/img/scene")
    s = ganti(s, '<script src="data.js"></script>\n<script src="js/teks.js"></script>',
              '<script src="/tema/lukisan/js/bawaan.js"></script>\n<script src="/tema/lukisan/js/teks.js"></script>\n'
              '<script src="/tema/lukisan/js/sambung.js"></script>')
    s = ganti(s, '<script type="module" src="js/tamu.js"></script>',
              '<script type="module" src="/tema/lukisan/js/platform.js"></script>')
    s = ganti(s, "const maps=e=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(e.peta||(e.tempat+' '+e.alamat));",
              "const maps=e=>/^https:\\/\\//.test(e.peta||'')?e.peta:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(e.peta||(e.tempat+' '+e.alamat));")
    s = ganti(s, "  t0=new Date(DATA.mulai);\n};\nisi();",
              "  t0=new Date(DATA.mulai);\n  if(window.__lukisanIsi)window.__lukisanIsi();\n};\nisi();")
    s = ganti(s, '</style>\n\n<div id="scroller">', '''/* Layar memuat (ADR-015): menutup isi bawaan sampai undangan dibaca dari platform; juga tempat pesan bila gagal */
#memuat{position:fixed;inset:0;z-index:80;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:24px;text-align:center;background:var(--paper);color:var(--ink)}
html.termuat #memuat{display:none}
#memuat .putar{width:34px;height:34px;border-radius:50%;border:3px solid #d3dcec;border-top-color:var(--blue);animation:putar 1s linear infinite}
#memuat.gagal .putar{display:none}
#memuat-judul{font:500 1.75rem/1.2 var(--serif);color:var(--blue);margin:0}
#memuat-teks{margin:0;max-width:32ch;font-size:0.9375rem}
@keyframes putar{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){#memuat .putar{animation:none}}
.pil{position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:70;background:var(--ink);color:#fff;font-size:0.8125rem;padding:6px 14px;border-radius:999px;pointer-events:none;max-width:92vw;text-align:center}
</style>

<div id="memuat" role="status" aria-live="polite"><div class="putar" aria-hidden="true"></div><p id="memuat-judul">Memuat undangan…</p><p id="memuat-teks"></p></div>

<div id="scroller">''')
    for a, b in [('<span data-f="p1">Sitlas</span>', '<span data-f="p1"></span>'), ('<span data-f="p2">Erwan</span>', '<span data-f="p2"></span>'),
                 ('<p class="big" data-f="p1">Sitlas</p>', '<p class="big" data-f="p1"></p>'), ('<p class="big" data-f="p2">Erwan</p>', '<p class="big" data-f="p2"></p>')]:
        s = s.replace(a, b)
    (TUJUAN / "lukisan.html").write_text(s)


def bawaan():
    src = (SUMBER / "data.js").read_text()
    body = src[src.index("window.DATA = {"):]
    head = ("/* Isi bawaan tema Lukisan Taman di platform SaraInvitation (ADR-015).\n"
            "   Dibuat ulang dari data.js motion-web oleh tools/salin-mesin-lukisan.py; jangan disunting langsung.\n"
            "   Isi undangan yang sebenarnya datang dari Firestore (invitations/{slug}.data) lewat platform.js. */\n")
    body = ganti(body, "  /* --- Undangan di platform SaraInvitation (Firestore invitations/{slug}) --- */\n  slug: 'sitlas-erwan',",
                 "  /* --- Undangan di platform: /l/{slug} --- */\n  slug: (location.pathname.match(/^\\/l\\/([a-z0-9-]{3,40})\\/?$/) || [])[1] || '',")
    body, n = re.subn(r"  /\* --- Google Sheet \(ADR-007\).*?sheetUrl: '[^']*',", "  /* Google Sheet motion-web tidak dipakai di platform */\n  sheetUrl: '',", body, flags=re.S)
    assert n == 1, "sheetUrl berubah"
    for a, b in [("p1: 'Sitlas',", "p1: '',"), ("p2: 'Erwan',", "p2: '',"), ("n1: 'Nama lengkap mempelai wanita'", "n1: ''"),
                 ("n2: 'Nama lengkap mempelai pria'", "n2: ''"), ("o1: 'Putri dari Bapak Nama Ayah & Ibu Nama Ibu'", "o1: ''"),
                 ("o2: 'Putra dari Bapak Nama Ayah & Ibu Nama Ibu'", "o2: ''"), ("hari: 'Sabtu',", "hari: '',"), ("tgl: '30 Januari 2027',", "tgl: '',"),
                 ("twibbonTombol: 'Foto dengan bingkai pernikahan',", "twibbonTombol: '',"), ("musik: 'musik/lagu.mp3',", "musik: '',")]:
        body = ganti(body, a, b)
    for k in ("akad", "resepsi"):
        body, n = re.subn(rf"  {k}: \{{.*?\n  \}},", f"  {k}: {{ jam: '', tempat: '', alamat: '', peta: '' }},", body, flags=re.S)
        assert n == 1, k
    body, n = re.subn(r"  rekening: \[.*?\n  \],", "  rekening: [],", body, flags=re.S)
    assert n == 1, "rekening"
    (TUJUAN / "tema/lukisan/js/bawaan.js").write_text(head + body)


if __name__ == "__main__":
    halaman()
    bawaan()
    for f in ("teks.js", "payload.js"):
        shutil.copyfile(SUMBER / "js" / f, TUJUAN / "tema/lukisan/js" / f)
    print("Mesin lukisan disalin dari", SUMBER)
