---
description: Verifikasi deploy di produksi lalu naikkan status prod
---
1. Pastikan run CI `deploy` terakhir di `main` hijau dan catat SHA-nya.
2. Buka https://undangan-pernikahan-9dd88.web.app (dengan dan tanpa `?to=Nama&g=id`) dan `/admin`.
3. Cek: sampul & nama tamu, kartu acara, kirim RSVP uji lalu hapus dari dashboard, kirim ucapan uji lalu hapus, login Google admin.
4. Hanya fitur yang benar-benar dicek → `prod: done`; hapus "deploy belum terkonfirmasi" dari `catatan`. `npm run matriks`, commit `chore(matriks): verifikasi produksi <SHA>`.
