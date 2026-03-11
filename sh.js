import axios from 'axios';
import fs from 'fs';

const PASSWORD = '25Juli1996';
const REF = 'cml08ozaz0aysdyjkzlt1fsqt';

const headers = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
  'Content-Type': 'application/json',
  origin: 'https://dashboard.shieldguards.net',
  referer: `https://dashboard.shieldguards.net/auth?ref=${REF}`,
  'accept-language': 'en-US,en;q=0.9',
  Cookie: `ref_code=${REF}`,
};

// ================= SIGNUP =================
async function signup(email) {
  try {
    const res = await axios.post(
      'https://dashboard.shieldguards.net/api/auth/signup-email',
      {
        email,
        password: PASSWORD,
        referralCode: REF,
      },
      { headers }
    );

    console.log(`[SIGNUP OK] ${email}`);
    return res.data;
  } catch (err) {
    console.log(`[SIGNUP FAIL] ${email}`, err.response?.data || err.message);
  }
}

// ================= LOGIN =================
async function login(email) {
  try {
    const res = await axios.post(
      'https://dashboard.shieldguards.net/api/auth/login-email',
      {
        email,
        password: PASSWORD,
        referralCode: REF,
      },
      { headers }
    );

    console.log(`[LOGIN OK] ${email}`);
    return res.data;
  } catch (err) {
    console.log(`[LOGIN FAIL] ${email}`, err.response?.data || err.message);
  }
}

// ================= LOOP EMAIL =================
async function main() {
  const emails = fs
    .readFileSync('email.txt', 'utf8')
    .split('\n')
    .map((e) => e.trim())
    .filter(Boolean);

  for (const email of emails) {
    console.log(`\nProcessing: ${email}`);
    await signup(email);
    await login(email);
  }

  console.log('\nDone.');
}

main();
