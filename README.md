# Kartu Natal rajutan

Kartu ucapan Natal yang seluruhnya dirajut di satu grid: huruf, salju, pohon, Opus bertopi Natal, dan QR hadiahnya. Satu modul QR sama dengan satu jahitan.

## Terbitkan di Vercel

1. Buka [vercel.com/new](https://vercel.com/new), pilih repo ini, lalu tekan **Deploy**. Tidak ada pengaturan build yang perlu diubah.
2. Buka situsnya, buka kadonya, lalu tekan **Simpan QR**. Gambar yang tersimpan siap dibagikan atau dicetak.

QR memakai domain produksi Vercel secara otomatis. Kalau nanti memakai domain sendiri, pasang domainnya **sebelum** menyimpan dan mencetak QR, atau isi `alamatSitus` di `kartu.config.js`.

## Masukkan hadiahnya

QR selalu mengarah ke `https://domainmu/hadiah`, dan alamat itu meneruskan orang ke link hadiahmu. Isi linknya di salah satu tempat ini, lalu deploy ulang:

- environment variable `GIFT_URL` di Vercel. Ini pilihan yang disarankan, karena link tidak terlihat di repo publik.
- `linkHadiah` di `kartu.config.js`, kalau repo-nya privat.

Kalau keduanya diisi, `GIFT_URL` yang dipakai.

Link bisa diganti kapan saja tanpa mengganti QR. Selama link masih kosong, QR membuka kartu dan memberi tahu bahwa hadiahnya belum diisi.

Hal yang perlu diingat:

- Siapa pun yang punya QR bisa membuka link hadiahnya. Batasi jumlah penerima dan nominalnya di aplikasi dompetmu.
- Pakai link **memberi** uang, misalnya GoPay Hadiah atau DANA Kaget. QRIS biasa adalah kode untuk **menerima** pembayaran.

## Kirim ke orang tertentu

Tambahkan nama di belakang alamat: `https://domainmu/?untuk=Budi`. Nama itu ikut dirajut di halaman depan.

Isi surat dan nama pengirimnya ada di `kartu.config.js`.

Saat kartu dibuka, Opus menuruni ritsleting sweater dan membukanya. Sentuhan atau guliran mempercepatnya. Animasi selalu menyala, juga di perangkat yang diatur untuk mengurangi gerakan; tombol **Salju** menghentikannya.

Musik juga menyala sejak awal. Kalau browser memblokirnya, musik mulai pada ketukan pertama. Tombol **Musik** mematikannya, dan pilihan itu diingat.

## Di HP

Kartu ini bisa dipasang seperti aplikasi dan tetap terbuka tanpa internet (kecuali saat mengambil hadiah):

- **Android (Chrome):** gulir ke bawah, tekan **Pasang di layar utama**.
- **iPhone (Safari):** tombol Bagikan, lalu **Tambah ke Layar Utama**.

Kain terangkat saat disentuh, HP bergetar saat Opus diketuk (Android), dan salju tertiup saat HP dimiringkan di perangkat yang mengizinkannya tanpa bertanya. Ketajaman gambar turun otomatis di HP yang lambat supaya animasinya tetap lancar.

## Jalankan di komputer sendiri

```sh
npm install
npm run dev
npm test
```

| Berkas | Isi |
| --- | --- |
| `src/patterns.js` | Semua pola rajut, termasuk Opus |
| `src/scene.js` | Susunan kain dan animasinya |
| `src/knit.js` | Shader yang mengubah piksel menjadi jahitan |
| `api/hadiah.js` | Pengalihan dari QR ke link hadiah |
