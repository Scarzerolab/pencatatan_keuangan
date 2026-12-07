# ERD — Pencatatan Keuangan

Diturunkan dari `FEATURES.md`, `DESKRIPSI-FRAME.md`, dan frame Dashboard, Periksa Struk, Tambah Manual, Membaca Struk.
Satu pengguna (belum ada login), satu dompet, mata uang Rupiah.

```mermaid
erDiagram
    KATEGORI ||--o{ TRANSAKSI : ""
    KATEGORI ||--o{ TARGET_ANGGARAN : ""
    STRUK |o--o| TRANSAKSI : ""

    KATEGORI {
        int id PK
        varchar nama "Makanan, Transportasi, Gaji, ..."
        enum jenis "pengeluaran | pemasukan"
    }

    TRANSAKSI {
        int id PK
        date tanggal
        varchar keterangan
        bigint jumlah "Rupiah, selalu positif"
        int kategori_id FK
        int struk_id FK "null = tambah manual, UNIQUE"
        timestamp dibuat_pada
        timestamp diubah_pada
    }

    TARGET_ANGGARAN {
        int id PK
        int kategori_id FK "hanya kategori pengeluaran"
        date bulan "tanggal 1 tiap bulan"
        bigint batas_jumlah "Rupiah"
    }

    STRUK {
        int id PK
        varchar nama_file
        varchar tipe_file "jpg | png | pdf"
        int ukuran_byte "maks 10 MB"
        varchar lokasi_file
        enum status "membaca | siap_diperiksa | gagal | disimpan"
        json hasil_baca "tebakan OCR: tanggal, keterangan, kategori, total"
        timestamp diunggah_pada
    }
```

## Tabel

**KATEGORI** — daftar pilihan di dropdown Kategori. Setiap kategori milik satu jenis, sehingga pilihan kategori di Tambah Manual berubah saat jenis diganti. Unik pada `(nama, jenis)`, jadi "Lainnya" boleh ada di pengeluaran dan pemasukan.

**TRANSAKSI** — baris di tabel Transaksi. Kolom *Jenis* di tabel diambil dari `kategori.jenis`, tidak disimpan dua kali, supaya jenis dan kategori tidak bisa saling bertentangan. `jumlah` disimpan positif dalam rupiah utuh (tanpa desimal); tanda +/− hanya untuk tampilan. Indeks pada `tanggal` untuk filter per bulan dan urutan terbaru di atas.

**TARGET_ANGGARAN** — isian dari "Atur Target": batas pengeluaran satu kategori untuk satu bulan. Unik pada `(kategori_id, bulan)`. Disimpan per bulan agar target bulan lalu tidak berubah saat target bulan ini diedit.

**STRUK** — berkas yang diunggah beserta hasil baca otomatis. Baris dibuat saat unggah (frame Membaca Struk, `status = membaca`), lalu `hasil_baca` mengisi form Periksa Struk. Transaksi baru dibuat setelah pengguna menekan Simpan Transaksi, dan saat itu `status = disimpan`. Jika pengguna menekan Batal, baris struk dan berkasnya dihapus. Satu struk menghasilkan paling banyak satu transaksi.

## Ringkasan bulanan (dihitung, bukan tabel)

Semua angka di Dashboard dihitung dari tabel di atas untuk bulan yang dipilih:

| Tampilan | Sumber |
|---|---|
| Pemasukan / Pengeluaran | `SUM(jumlah)` transaksi bulan itu, dikelompokkan `kategori.jenis` |
| Saldo bulan ini | pemasukan − pengeluaran |
| Pengeluaran per kategori | `SUM(jumlah)` per `kategori_id`, jenis pengeluaran |
| Sisa / Lebih target | `target_anggaran.batas_jumlah` − pengeluaran kategori itu |
| Diagram anggaran vs pengeluaran | gabungan dua baris di atas per kategori |

## Belum dimodelkan

Pengguna/login, banyak dompet, transaksi berulang, dan rincian item per baris struk (struk hanya menyimpan total). Tambahkan tabel `pengguna` dan kolom `pengguna_id` di semua tabel bila nanti perlu multi-pengguna.
