// Semua yang perlu kamu ganti ada di file ini.
export default {
  // Link hadiah digital, misalnya DANA Kaget. Harus berupa link https.
  // Boleh juga dikosongkan di sini dan diisi lewat environment variable GIFT_URL di Vercel.
  linkHadiah: '',

  // Namamu, muncul sebagai tanda tangan di label. Kosongkan kalau tidak perlu.
  pengirim: '',

  // Nama penerima bawaan. Untuk tiap orang, cukup kirim link dengan ?untuk=Nama
  penerima: '',

  tahun: 2026,

  // Satu baris = satu paragraf.
  pesan: [
    'Semoga Natalmu hangat: rumah yang ramai, nastar yang tidak cepat habis, dan orang-orang yang kamu sayang ada di dekatmu.',
    'Terima kasih sudah menjadi bagian dari tahunku. Di bawah ada hadiah kecil untukmu.',
  ],

  // Alamat situs untuk QR. Kosongkan supaya memakai domain produksi Vercel secara otomatis.
  alamatSitus: '',
};
