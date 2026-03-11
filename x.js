import axios from 'axios';
import readline from 'readline';

/* ================= CLI INPUT ================= */
function ask(q) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((res) =>
    rl.question(q, (a) => {
      rl.close();
      res(a.trim());
    })
  );
}

/* ================= UTILS ================= */
function extractCsrf(cookie) {
  const m = cookie.match(/xcheck_csrf=([^;]+)/);
  return m ? m[1] : null;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ================= AXIOS CLIENT ================= */
function createClient(cookie, csrf) {
  return axios.create({
    baseURL: 'https://xchecks.io',
    withCredentials: true,
    headers: {
      accept: '*/*',
      'accept-language': 'en-US,en;q=0.9',
      'sec-ch-ua': '"Google Chrome";v="143", "Chromium";v="143", "Not A(Brand";v="24"',
      'sec-ch-ua-mobile': '?0',
      'sec-ch-ua-platform': '"Windows"',
      'sec-fetch-dest': 'empty',
      'sec-fetch-mode': 'cors',
      'sec-fetch-site': 'same-origin',
      referer: 'https://xchecks.io/points',
      cookie,
      'x-csrf-token': csrf,
    },
  });
}

/* ================= API ================= */
const getTasks = (client) => client.get('/api/points/tasks').then((r) => r.data);

const clickTask = (client, id) => client.post(`/api/points/tasks/${id}/click`);

const verifyTask = (client, id) => client.post(`/api/points/tasks/${id}/verify`);

/* ================= MAIN FLOW ================= */
async function main() {
  const cookie = await ask('Paste cookie (xcheck.sid=...; xcheck_csrf=...):\n');

  if (!cookie) return console.error('❌ Cookie kosong');

  const csrf = extractCsrf(cookie);
  if (!csrf) return console.error('❌ xcheck_csrf tidak ditemukan');

  const client = createClient(cookie, csrf);

  console.log('\n📥 Fetching tasks...');
  const tasks = await getTasks(client);

  const runnable = tasks.filter((t) => t.canComplete);

  console.log(`✅ Task bisa dikerjakan: ${runnable.length}\n`);

  for (const task of runnable) {
    try {
      process.stdout.write(`🖱️  CLICK  ${task.code} ... `);
      await clickTask(client, task.id);
      console.log('OK');

      await sleep(500); // kecil tapi penting

      process.stdout.write(`🔎 VERIFY ${task.code} ... `);
      await verifyTask(client, task.id);
      console.log('OK\n');
    } catch (e) {
      if (e.response) {
        console.log(`❌ FAIL (${e.response.status})\n`);
      } else {
        console.log('❌ ERROR\n');
      }
    }
  }

  console.log('🎉 Semua task selesai diproses');
}

main().catch((err) => {
  console.error('Fatal error:', err.message);
});
