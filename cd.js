// Jalankan dengan: node decode_base64.js

// Contoh Base64 input (ganti sesuai kebutuhan)
const encoded =
  'Z2FsdWhzYW5qYXlhdUBnbWFpbC5jb206ODMxMzU2OjE3NjI1NTk4Njk6ZmMzNTIzNjI5Mzc2NDJiYjQ1ZDMwZTY4NjNkNTUzYmM6ZjViNDAwZjdjZjI4ODRmNTE2ZTliZTE0OWU2ZTFiZjZiY2U3MDk2Yjk4OWEzNGYyZjE1MzJhNGRhMmZmYTU0Mw';

// 🧩 Decode dari Base64 ke teks biasa
const decoded = Buffer.from(encoded, 'base64').toString('utf-8');
console.log('📜 Decoded text:\n', decoded);

// 🚀 Pisahkan jika formatnya dipisah dengan titik dua (:)
const parts = decoded.split(':');

if (parts.length >= 5) {
  const [email, code, timestamp, nonce, hash] = parts;
  console.log('\n🧩 Parsed result:');
  console.log('📧 Email:     ', email);
  console.log('🆔 Code:      ', code);
  console.log('🕒 Timestamp: ', timestamp);
  console.log('🔑 Nonce:     ', nonce);
  console.log('🧩 Hash:      ', hash);
} else {
  console.log('\n⚠️ Format tidak sesuai, hanya hasil decode mentah ditampilkan.');
}
