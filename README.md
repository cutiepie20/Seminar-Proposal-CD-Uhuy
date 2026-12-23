# Seminar Proposal: Monitoring Ketersediaan dan Kualitas Air di Lingkungan Rural

Presentasi 16 slide berbasis HTML, CSS, dan JavaScript. Tidak perlu proses build dan tidak memuat apa pun dari internet.

## Menjalankan

Buka `index.html` di Chrome atau Edge.

## Memasang di GitHub Pages

1. Buat repository baru, lalu unggah seluruh isi folder ini. `index.html` harus berada di folder paling atas.
2. Buka Settings, Pages, lalu pilih Deploy from a branch.
3. Pilih branch `main` dan folder `/ (root)`, lalu Save.
4. Tautan muncul di halaman yang sama setelah beberapa menit.

## Struktur

| Lokasi | Isi |
|---|---|
| `index.html` | Isi 16 slide |
| `css/style.css` | Warna, tata letak, transisi, tampilan ponsel |
| `css/katex.css` | Gaya rumus |
| `js/core.js` | Navigasi, skala layar, mode potret dan landscape, keterangan kursor |
| `js/sims.js` | Simulasi dan grafik di tiap slide |
| `js/scenes.js` | Adegan 3D: medan, PCB, dan valve |
| `js/data.js` | Teks keterangan komponen, kabel, dan pin |
| `js/gambar.js` | Gambar Fritzing, skematik KiCad, dan data PCB |
| `js/three.min.js` | Pustaka three.js |
| `assets/` | Foto, logo, ikon SDG, dan font |

## Kontrol

| Perangkat | Kontrol |
|---|---|
| Laptop | Panah kanan dan kiri untuk maju dan mundur, panah atas dan bawah untuk pindah slide, F layar penuh, G semua slide, A hentikan animasi |
| Ponsel, potret | Geser gambar atau tekan panah untuk pindah slide, tekan Mode landscape untuk presentasi |
| Ponsel, landscape | Tombol di sisi kanan: kembali ke potret, semua slide, mundur, maju, dan Aa untuk memperbesar teks. Tombol kembali ponsel juga mengembalikan ke potret |

Pustaka: three.js (MIT), KaTeX (MIT), Geist (SIL OFL 1.1).
