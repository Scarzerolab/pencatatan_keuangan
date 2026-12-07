# Fitur — Pencatatan Keuangan

Web, satu halaman dashboard, bahasa Indonesia, mata uang Rupiah (Rp). Gaya visual: lihat `DESIGN.md`.

## 1. Unggah struk (baca otomatis)

- Tombol **Unggah Struk**: pilih foto/PDF struk (seret-lepas atau pilih file).
- Struk dibaca otomatis (OCR) → isian terisi: tanggal, keterangan (nama toko/barang), kategori (tebakan), jenis = Pengeluaran, jumlah (total).
- Pengguna **memeriksa dan mengoreksi** isian sebelum disimpan. Tidak ada yang tersimpan tanpa konfirmasi.
- Tetap bisa **tambah manual** tanpa struk (mis. untuk pemasukan).

## 2. Tabel transaksi

| Kolom | Isi |
|---|---|
| Tanggal | dd/mm/yyyy |
| Keterangan | teks bebas |
| Kategori | dari daftar kategori |
| Jenis | Pengeluaran / Pemasukan |
| Jumlah | Rp, rata kanan |

- Diurutkan dari tanggal terbaru, dibatasi ke bulan yang dipilih.
- Ubah / hapus per baris.

## 3. Ringkasan bulanan

Pemilih bulan di atas; semua angka mengikuti bulan itu.

- **Arus kas**: total pemasukan, total pengeluaran, selisih (saldo bulan ini).
- **Pengeluaran per kategori**: daftar kategori dengan totalnya.
- **Target pengeluaran**: batas anggaran per kategori (diisi pengguna) dan sisa/lebihnya.
- **Diagram anggaran vs pengeluaran**: satu diagram batang per kategori, anggaran dan realisasi berdampingan.

## Belum termasuk

Login/multi-pengguna, banyak rekening/dompet, transaksi berulang, ekspor. Tambah bila dibutuhkan.
