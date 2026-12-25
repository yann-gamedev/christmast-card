// Semua yang perlu kamu ganti ada di file ini.
export default {
  // Link hadiah digital, misalnya GoPay Hadiah. Harus berupa link https.
  // Kalau repo ini publik, biarkan kosong dan isi environment variable GIFT_URL di Vercel,
  // supaya hadiahmu tidak diambil orang yang kebetulan membaca kode ini.
  linkHadiah: '',

  // Nama aplikasi dompetnya, muncul di tombol dan petunjuk. Boleh dikosongkan.
  dompet: 'GoPay',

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
