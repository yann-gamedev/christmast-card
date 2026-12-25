// Semua yang perlu kamu ganti ada di file ini.
export default {
  // Link hadiah digital, misalnya GoPay Hadiah. Harus berupa link https.
  // Kalau repo ini publik, biarkan kosong dan isi environment variable GIFT_URL di Vercel,
  // supaya hadiahmu tidak diambil orang yang kebetulan membaca kode ini.
  linkHadiah: '',

  // Nama aplikasi dompetnya, muncul di tombol dan petunjuk. Boleh dikosongkan.
  dompet: 'GoPay',

  // Namamu, muncul sebagai tanda tangan di surat.
  pengirim: 'Chris',

  // Nama penerima bawaan. Untuk tiap orang, cukup kirim link dengan ?untuk=Nama
  penerima: '',

  // Isi surat. Satu baris di `pesan` = satu paragraf.
  judul: 'Selamat Hari Raya Natal 2026!',
  pesan: [
    'Kiranya damai dan kasih Kristus senantiasa menyertai setiap langkah kita. Semoga sukacita Natal membawa kehangatan dalam keluarga, pengharapan di tengah kesulitan, serta kekuatan untuk menyambut hari esok.',
    'Di tengah segala kesibukan dan perjalanan hidup, semoga Natal mengingatkan kita akan arti kasih, pengampunan, dan pengharapan yang sesungguhnya.',
  ],
  ayat: 'Glory to God in the highest, and on earth peace, goodwill toward men.',
  penutup: 'Tuhan memberkati kita semua.',

  // Alamat situs untuk QR. Kosongkan supaya memakai domain produksi Vercel secara otomatis.
  alamatSitus: '',
};
