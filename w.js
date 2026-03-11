import fs from 'fs/promises';

const URL = 'https://app.us17.list-manage.com/subscribe/post';

const BASE_PAYLOAD =
  'u=5e6a136fcea9ada83cfb00085' +
  '&id=ce0207de94' +
  '&amp%3Bf_id=00ddfde2f0%22+method%3D%22post%22+id%3D%22mc-embedded-subscribe-form%22+name%3D%22mc-embedded-subscribe-form';

const headers = {
  'content-type': 'application/x-www-form-urlencoded;charset=UTF-8',
  'sec-ch-ua': '"Google Chrome";v="143", "Chromium";v="143", "Not A(Brand";v="24"',
  'sec-ch-ua-mobile': '?0',
  'sec-ch-ua-platform': '"Windows"',
  Referer: 'https://www.supanova.app/',
};

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

async function subscribeEmail(email) {
  const body = `${BASE_PAYLOAD}&MERGE0=${encodeURIComponent(email)}`;

  const res = await fetch(URL, {
    method: 'POST',
    headers,
    body,
  });

  const text = await res.text();

  return {
    email,
    status: res.status,
    ok: res.ok,
    length: text.length,
  };
}

async function run() {
  const file = await fs.readFile('email.txt', 'utf-8');
  const emails = file
    .split('\n')
    .map((e) => e.trim())
    .filter(Boolean);

  console.log(`📨 Total email: ${emails.length}\n`);

  for (let i = 0; i < emails.length; i++) {
    const email = emails[i];

    try {
      const result = await subscribeEmail(email);
      console.log(`✅ [${i + 1}/${emails.length}] ${email} → ${result.status}`);
    } catch (err) {
      console.log(`❌ [${i + 1}] ${email} → ERROR`);
    }

    // ⏱️ delay agar aman
    await delay(1500);
  }

  console.log('\n🎉 Selesai');
}

run();
