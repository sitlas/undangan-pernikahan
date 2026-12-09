# ADR-003 — Login admin hanya Google

- Status: Diterima (menggantikan rencana login email/kata sandi)
- Tanggal: 9 Desember 2026

## Keputusan
- K1. Dashboard `/admin` hanya punya tombol "Masuk dengan Google".
- K2. Admin = email Google yang tercantum di `isAdmin()` (`sitlaswb@gmail.com`). Akun lain bisa login tapi semua bacaan data admin ditolak aturan; halaman menampilkan cara menambah admin.
- K2a. Superadmin (ADR-008 K1) adalah admin yang juga boleh mengganti tema.
- K3. Tidak ada kata sandi yang dibuat atau disimpan untuk aplikasi ini.

## Akibat
- Provider Email/Password masih aktif di Firebase Auth tetapi tidak dipakai; boleh dimatikan.
- Menambah admin = ubah `firestore.rules` + commit (ikut terdeploy oleh ADR-005).
