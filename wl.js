import axios from 'axios';
import fs from 'fs/promises';

/* ================= AXIOS INSTANCE ================= */
const api = axios.create({
  baseURL: 'https://core-api-development-5af3.up.railway.app',
  timeout: 15000,
  headers: {
    accept: '*/*',
    'accept-language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
    'content-type': 'application/json',
    Referer: 'https://waitlist.grantfox.xyz/',
  },
});

/* ================= FUNCTION SEND EMAIL ================= */
async function submitEmail(email) {
  try {
    const response = await api.post('/api/beta-waitlist', {
      email: email.trim(),
    });

    console.log(`✅ SUCCESS: ${email}`);
    return response.data;
  } catch (error) {
    console.log(`❌ FAILED: ${email} | ${error.response?.status || error.message}`);
  }
}

/* ================= MAIN LOOP ================= */
async function main() {
  try {
    const file = await fs.readFile('email.txt', 'utf-8');
    const emails = file.split('\n').filter(Boolean);

    console.log(`📧 Total Email: ${emails.length}\n`);

    for (const email of emails) {
      await submitEmail(email); // sequential (tunggu satu selesai baru lanjut)
    }

    console.log('\n🎉 DONE ALL EMAILS');
  } catch (err) {
    console.error('Error reading file:', err.message);
  }
}

main();
