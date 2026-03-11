const API_BASE = 'https://wurk.fun/api';

let USERNAME_TWITTER = '';
const CACHE_KEY = 'done_jobs';
let STOP_FLAG = true;
const template = 'Wurk.fun Simply repost and comment on Twitter to earn SOL. #WURK';
const custom_description = 'Just apply im testing something.';

const logEl = document.getElementById('log'); //
const toggleBtn = document.getElementById('toggleRun');
log('🔧 Wurk Panel v1.2 loaded', '#aaa');

// ====================================================
// 🧠 Utility & Logging
// ====================================================
function log(msg, color = '#8cf') {
  const time = new Date().toLocaleTimeString();
  logEl.innerHTML += `<span style="color:${color}">[${time}] ${msg}</span>\n`;
  if (logEl.childNodes.length > 500)
    logEl.innerHTML = logEl.innerHTML.split('\n').slice(-300).join('\n');
  logEl.scrollTop = logEl.scrollHeight;
  console.log(msg);
} //

async function getDoneJobs() {
  return new Promise((resolve) =>
    chrome.storage.local.get([CACHE_KEY], (r) => resolve(r[CACHE_KEY] || []))
  );
}

async function saveDoneJob(jobid) {
  const data = await getDoneJobs();
  if (!data.includes(jobid)) {
    data.push(jobid);
    await chrome.storage.local.set({ [CACHE_KEY]: data });
    log(`💾 Job ${jobid} disimpan ke cache`, '#aaa');
  }
}

// ===================================================
// 🔐 Fungsi global: Ambil header autentikasi lengkap
// ===================================================
async function getAuthHeaders(extra = {}) {
  try {
    // 🔍 Ambil semua cookie dari domain wurk.fun
    const cookies = await chrome.cookies.getAll({ domain: 'wurk.fun' });
    if (!cookies?.length) {
      log('⚠️ Tidak ada cookie ditemukan untuk wurk.fun.', '#ff9');
    }

    // 🔑 Gabungkan semua cookie menjadi string
    const cookieStr = cookies.map((c) => `${c.name}=${c.value}`).join('; ');
    const xsrfToken = cookies.find((c) => c.name === 'XSRF-TOKEN')?.value || '';

    // 🧩 Header mirip Chrome asli (sesuai verifyComment)
    const headers = {
      accept: '*/*',
      'accept-language': 'en-US,en;q=0.9',
      'content-type': 'application/json',
      priority: 'u=1, i',
      'sec-ch-ua': '"Google Chrome";v="141", "Not?A_Brand";v="8", "Chromium";v="141"',
      'sec-ch-ua-mobile': '?0',
      'sec-ch-ua-platform': '"Windows"',
      'sec-fetch-dest': 'empty',
      'sec-fetch-mode': 'cors',
      'sec-fetch-site': 'same-origin',
      'x-csrf-token': xsrfToken,
      cookie: cookieStr,
      ...extra, // opsional tambahan dari pemanggil
    };

    return headers;
  } catch (err) {
    log(`❌ Gagal ambil auth headers: ${err.message}`, '#f66');
    return {
      accept: '*/*',
      'content-type': 'application/json',
    };
  }
}

async function safeFetch(url, options = {}, retryDelay = 3000, timeout = 15000, maxRetries = 5) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeout);

    try {
      const res = await fetch(url, { ...options, signal: ctrl.signal });
      clearTimeout(timer);

      // ⚠️ Stop retry kalau error-nya permanen (409, 400, 403)
      if ([400, 403, 409].includes(res.status)) return res;

      if (!res.ok) {
        log(`⚠️ Fetch gagal (HTTP ${res.status}) percobaan ${attempt}/${maxRetries}`, '#f99');
        if (attempt < maxRetries) {
          await delay(retryDelay);
          continue;
        }
        log(`❌ Gagal setelah ${maxRetries} percobaan: ${url}`, '#f66');
        return res;
      }

      // ✅ Sukses
      if (attempt > 1) log(`✅ Fetch berhasil di percobaan ${attempt}`, '#9f9');
      return res;
    } catch (err) {
      clearTimeout(timer);
      const msg = err.name === 'AbortError' ? 'Timeout' : err.message;
      log(`⚠️ Fetch error (${msg}) percobaan ${attempt}/${maxRetries}`, '#f99');

      if (attempt < maxRetries) {
        await delay(retryDelay);
      } else {
        log(`❌ Fetch gagal permanen setelah ${maxRetries} percobaan: ${url}`, '#f66');
        throw err;
      }
    }
  }
}

// ====================================================
// 📦 Ambil list job (hanya short_id saja)
// ====================================================
async function getJobs() {
  const url = `${API_BASE}/jobs/cards/open?sort=reward_desc&limit=12&offset=0`;
  try {
    const res = await safeFetch(url, { headers: await getAuthHeaders() });
    const data = await res.json().catch(() => ({}));
    const jobs = (data.jobs || []).map((j) => j.short_id);
    log(`📦 Ditemukan ${jobs.length} job dari API`, '#9cf');
    return jobs;
  } catch (err) {
    log(`❌ Gagal ambil jobs: ${err.message}`, '#f66');
    return [];
  }
}

// ====================================================
// 🔍 Ambil detail job berdasarkan short_id
// ====================================================
async function jobInfo(short_id) {
  const url = `${API_BASE}/jobs/cards/profile/${short_id}`;
  try {
    const res = await safeFetch(url, { headers: await getAuthHeaders() });
    const data = await res.json().catch(() => ({}));
    log(`ℹ️ Job info berhasil diambil: ${short_id}`, '#aaf');
    return data; // langsung return JSON response mentah
  } catch (err) {
    log(`❌ Gagal ambil job info ${short_id}: ${err.message}`, '#f66');
    return null;
  }
}

// ====================================================
// 🧩 Jalankan 1 step captcha
// ====================================================
async function verifyStep(jobid, captchaId, step) {
  const type = step.type;
  const cfg = step.config || {};
  let payload = {};

  if (type === 'hold')
    payload = { heldMs: Math.max(0, (cfg.targetMs || 0) + (cfg.tolerance || 0) - 20) };
  else if (type === 'target-tap') payload = { hits: cfg.sequence || [] };
  else if (type === 'slider-snap') payload = { value: (cfg.target || 0) + 2 };
  else if (type === 'switches') payload = cfg;

  const res = await safeFetch(`${API_BASE}/jobs/${jobid}/captcha/verify`, {
    method: 'POST',
    headers: await getAuthHeaders(),
    body: JSON.stringify({ id: captchaId, type, payload }),
  });

  const data = await res.json().catch(() => ({}));
  const ok = res.ok && data.ok !== false;
  const done = data.done === true;
  log(`🧩 Step ${type} → ${ok ? '✅ OK' : '❌ FAIL'} | done=${done}`, ok ? '#6f6' : '#f66');
  return { ok, done, data };
}

// ====================================================
// 📍 Ambil URL repost dari API Wurk
// ====================================================
async function getRepostUrl(jobid) {
  log(`🔍 Mengambil repost URL untuk job ${jobid}...`, '#9cf');
  const res = await safeFetch(`${API_BASE}/jobs/${jobid}/repost-url`, {
    headers: await getAuthHeaders(),
  });
  const data = await res.json().catch(() => ({}));
  const url = data.url || null;
  if (url) {
    log(`🔗 Repost URL: ${url}`, '#6f6');
  } else log(`❌ Tidak berhasil mendapatkan repost URL`, '#f66');
  return url;
}

// ====================================================
// 💸 Withdraw saldo otomatis
// ====================================================
async function withdraw() {
  const url = `${API_BASE}/withdraw`;

  try {
    const headers = await getAuthHeaders();
    const res = await safeFetch(url, {
      method: 'POST',
      headers: {
        ...headers,
        'content-type': 'application/json',
      },
    });

    const data = await res.json().catch(() => ({}));

    if (res.ok) {
      log('💸 Withdraw sukses!', '#6f6');
      console.log('[withdraw] ✅ Response:', data);
      return { ok: true, data };
    } else {
      log(`❌ Withdraw gagal (${res.status}): ${data.message || 'Unknown error'}`, '#f66');
      console.error('[withdraw] ❌ Error:', data);
      return { ok: false, data };
    }
  } catch (err) {
    log(`❌ Error saat withdraw: ${err.message}`, '#f66');
    console.error('[withdraw] 💥 Exception:', err);
    return { ok: false, error: err.message };
  }
}

// ====================================================
// 🤖 Jalankan captcha penuh
// ====================================================
async function runCaptcha(job) {
  log(`🤖 Mulai captcha untuk job ${job.short_id}`, '#6ff');

  const startRes = await safeFetch(`${API_BASE}/jobs/${job.short_id}/captcha/start`, {
    method: 'POST',
    headers: await getAuthHeaders(),
  });

  const startData = await startRes.json().catch(() => ({}));
  const captchaId = startData.id;
  const steps = startData.steps || [];

  for (const step of steps) {
    if (STOP_FLAG) return false;
    const { ok, done } = await verifyStep(job.short_id, captchaId, step);
    if (!ok) return false;
    if (done) break;
    await new Promise((r) => setTimeout(r, 800));
  }

  await saveDoneJob(job.short_id);
  return true;
}

async function retweetByUrl(tweetUrl) {
  log(`🔗 Membuka tweet target: ${tweetUrl}`, '#9cf');

  return new Promise((resolve) => {
    chrome.tabs.create({ url: tweetUrl }, async (tab) => {
      if (!tab || !tab.id) {
        log('❌ Tidak bisa membuka tab Twitter.', '#f66');
        return resolve(false);
      }

      const tabId = tab.id;
      const tweetId = tweetUrl.split('/').pop().split('?')[0];

      const inject = async (fn, args = []) => {
        try {
          const res = await chrome.scripting.executeScript({
            target: { tabId },
            func: fn,
            args,
          });
          return res?.[0]?.result;
        } catch {
          return null;
        }
      };

      try {
        // === 1. Pastikan tweet dimuat
        let ready = false;
        for (let i = 0; i < 15; i++) {
          const found = await inject(
            (tweetId) => {
              const arts = Array.from(document.querySelectorAll('article'));
              for (const a of arts) {
                const link = a.querySelector('a[href*="/status/"]');
                if (link && link.href.includes(tweetId)) return true;
              }
              return false;
            },
            [tweetId]
          );
          if (found) {
            ready = true;
            break;
          }
          // scroll perlahan ke bawah untuk tweet yang belum muncul
          await inject(() => window.scrollBy(0, window.innerHeight / 2));
          await new Promise((r) => setTimeout(r, 1200));
        }

        if (!ready) {
          log('⚠️ Tweet tidak ditemukan di halaman (mungkin reply tersembunyi).', '#ff9');
          chrome.tabs.remove(tabId);
          return resolve(false);
        }

        log('✅ Tweet target berhasil dimuat.', '#6f6');

        // === 2. Deteksi & klik tombol repost pada tweet target
        const clicked = await inject(
          (tweetId) => {
            const arts = Array.from(document.querySelectorAll('article'));
            let target = null;

            for (const a of arts) {
              const link = a.querySelector('a[href*="/status/"]');
              if (link && link.href.includes(tweetId)) {
                target = a;
                break;
              }
            }

            if (!target) return { status: 'not_found' };

            // cek apakah sudah diretweet
            const un = target.querySelector(
              'button[data-testid="unretweet"], div[aria-label*="Undo Repost"], div[aria-label*="Batalkan posting ulang"]'
            );
            if (un) return { status: 'already' };

            // cari tombol repost
            const rt =
              target.querySelector('button[data-testid="retweet"]') ||
              target.querySelector('div[aria-label*="Repost"]') ||
              target.querySelector('div[aria-label*="Retweet"]') ||
              target.querySelector('div[aria-label*="Bagikan postingan"]');

            if (rt) {
              rt.scrollIntoView({ behavior: 'instant', block: 'center' });
              rt.click();
              return { status: 'popup' };
            }
            return { status: 'not_found' };
          },
          [tweetId]
        );

        const status = clicked?.status || 'not_found';
        if (status === 'already') {
          log('⏩ Sudah direpost sebelumnya.', '#ff9');
          chrome.tabs.remove(tabId);
          return resolve(true);
        } else if (status === 'not_found') {
          log('⚠️ Tombol retweet tidak ditemukan pada tweet target.', '#ff9');
          chrome.tabs.remove(tabId);
          return resolve(false);
        }

        // === 3. Konfirmasi popup retweet
        let confirmed = false;
        for (let attempt = 1; attempt <= 5; attempt++) {
          confirmed = await inject(() => {
            const opts = document.querySelectorAll('div[role="menuitem"]');
            for (const el of opts) {
              const t = el.innerText?.toLowerCase() || '';
              if (t.includes('retweet') || t.includes('repost')) {
                el.click();
                return true;
              }
            }
            return false;
          });
          if (confirmed) break;
          log(`↻ Mencoba klik konfirmasi (attempt ${attempt})...`, '#ccc');
          await new Promise((r) => setTimeout(r, 800));
        }

        if (confirmed) log('✅ Retweet berhasil!', '#6f6');
        else log('⚠️ Gagal menemukan konfirmasi retweet.', '#ff9');

        // === 2. Klik Like jika belum di-Like ===
        const liked = await inject(
          (tweetId) => {
            const arts = Array.from(document.querySelectorAll('article'));
            const target = arts.find((a) => {
              const link = a.querySelector('a[href*="/status/"]');
              return link && link.href.includes(tweetId);
            });
            if (!target) return 'not_found';

            const already = target.querySelector('button[data-testid="unlike"]');
            if (already) return 'already_liked';

            const likeBtn = target.querySelector('button[data-testid="like"]');
            if (likeBtn) {
              likeBtn.scrollIntoView({ behavior: 'instant', block: 'center' });
              likeBtn.click();
              return 'liked';
            }
            return 'no_button';
          },
          [tweetId]
        );

        if (liked === 'liked') log('❤️ Tweet berhasil di-like.', '#f9a');
        else if (liked === 'already_liked') log('❤️ Tweet sudah di-like.', '#ccc');
        else log('⚠️ Tombol Like tidak ditemukan.', '#ff9');

        // === 4. Tunggu dan tutup tab
        await new Promise((r) => setTimeout(r, 2500));
        chrome.tabs.remove(tabId);
        resolve(true);
      } catch (err) {
        log(`❌ Error inject retweet: ${err.message}`, '#f66');
        try {
          chrome.tabs.remove(tabId);
        } catch {}
        resolve(false);
      }
    });
  });
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function generateComment(prompt) {
  try {
    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      log('⚠️ Prompt kosong, gunakan fallback komentar.', '#ff9');
      return null;
    }

    if (prompt.toLowerCase().includes('wurk')) {
      prompt = `${prompt}\n${template}`;
    }

    const res = await puter.ai.chat(
      `Make a positive, natural, and polite comment to this tweet: "${prompt}"`
    );

    const generated =
      res.output ||
      res.message?.content ||
      res.choices?.[0]?.message?.content ||
      res.choices?.[0]?.text ||
      res.generated_text ||
      res.outputs?.[0]?.generated_text ||
      res.data?.[0]?.generated_text ||
      '';

    if (!generated || typeof generated !== 'string' || !generated.trim()) {
      log('⚠️ Puter response tidak berisi konten valid. Gunakan fallback.', '#ff9');
      console.warn('Puter response parsed:', res);
      return 'Let’s build together! #WURK 🚀';
    }

    let comment = generated
      .replace(/\r?\n+/g, ' ')
      .replace(/[*_`"“”‘’]+/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    const sentences = comment.match(/[^.!?]+[.!?]?/g) || [comment];
    if (sentences.length > 2) {
      comment = sentences.slice(0, 2).join(' ').trim();
    }

    const words = comment.split(' ');
    if (words.length > 15) {
      comment = words.slice(0, 15).join(' ') + '...';
    }

    if (comment.length > 100) {
      comment = comment.slice(0, 100);
      const cut = comment.lastIndexOf(' ');
      comment = comment.slice(0, cut) + '...';
    }

    if (!comment) comment = 'Let’s build together! #WURK 🚀';

    log(`🧠 Komentar dihasilkan (${comment.length} karakter): ${comment}`, '#9cf');
    return comment;
  } catch (err) {
    log(`❌ Gagal generate comment: ${err.message}`, '#f66');
    console.error(err);
    return 'Keep pushing innovation! #WURK';
  }
}

async function generateCommentv2(messageMarkdown, tweetText) {
  try {
    const instruction = messageMarkdown?.trim() || '';
    const basePrompt = `
You're writing a positive, natural, and human-like Twitter comment.
Instruction from creator: "${instruction}"
Tweet content: "${tweetText}"
Respond with ONLY one short comment (max 25 words), no hashtags or emojis repetition, and sound like a real user.
`;

    const res = await puter.ai.chat(basePrompt);

    const generated =
      res.output ||
      res.message?.content ||
      res.choices?.[0]?.message?.content ||
      res.choices?.[0]?.text ||
      res.generated_text ||
      res.outputs?.[0]?.generated_text ||
      res.data?.[0]?.generated_text ||
      '';

    if (!generated || typeof generated !== 'string' || !generated.trim()) {
      log('⚠️ AI tidak menghasilkan konten valid, gunakan fallback.', '#ff9');
      return 'Let’s build together! #WURK 🚀';
    }

    // 🧹 Bersihkan hasil AI
    const comment = generated
      .replace(/\r?\n+/g, ' ')
      .replace(/["*_`]+/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    log(`💬 Komentar dihasilkan (${comment.split(' ').length} kata): ${comment}`, '#9cf');
    return comment;
  } catch (err) {
    log(`❌ Gagal generate comment: ${err.message}`, '#f66');
    console.error(err);
  }
}

// ====================================================
// 🧾 ACK Job (konfirmasi ambil job)
// ====================================================
async function ackJob(jobid) {
  const url = `${API_BASE}/jobs/${jobid}/ack`;
  try {
    const res = await safeFetch(url, {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: null,
    });
    if (res.ok) {
      log(`✅ Job ${jobid} berhasil di-ack.`, '#6f6');
      return true;
    } else {
      log(`⚠️ Gagal ack job ${jobid}: ${res.status}`, '#ff9');
      return false;
    }
  } catch (err) {
    log(`❌ Error ack job ${jobid}: ${err.message}`, '#f66');
    return false;
  }
}

async function getPostUrl(jobid) {
  log(`🔍 Mengambil post URL untuk job ${jobid}...`, '#9cf');
  try {
    const res = await safeFetch(`${API_BASE}/jobs/${jobid}/post-url`, {
      headers: await getAuthHeaders(),
    });

    const data = await res.json().catch(() => ({}));
    const url = data?.url || null;

    if (url) {
      log(`🔗 Post URL ditemukan: ${url}`, '#6f6');
      return url;
    } else {
      log(`⚠️ Tidak ada URL post ditemukan untuk job ${jobid}`, '#ff9');
      return null;
    }
  } catch (err) {
    log(`❌ Gagal ambil post URL untuk job ${jobid}: ${err.message}`, '#f66');
    return null;
  }
}

async function verifyComment(jobId, commentUrl) {
  const url = `https://wurk.fun/api/jobs/${jobId}/verify-comment`;

  try {
    const headers = await getAuthHeaders();

    const body = JSON.stringify({ input: commentUrl });

    // 🪵 Log debug sebelum request
    console.log('[verifyComment] 🛰️ Request Debug:', {
      endpoint: url,
      method: 'POST',
      headers,
      body: JSON.parse(body),
    });

    const res = await fetch(url, {
      method: 'POST',
      headers: headers,
      body,
    });

    const rawText = await res.text();

    // 🪵 Log semua hasil mentah
    console.log('[verifyComment] 📦 Raw Response:', {
      status: res.status,
      ok: res.ok,
      body: rawText,
    });

    let data = {};
    try {
      data = JSON.parse(rawText);
    } catch {
      console.warn('[verifyComment] ⚠️ Response bukan JSON valid:', rawText);
    }

    // 🪵 Debug pesan API
    console.log('[verifyComment] 🧠 Parsed Response:', data);

    if (data?.message?.toLowerCase?.().includes('pid or url required')) {
      console.warn('⚠️ Server bilang: pid or url required — kemungkinan input kosong');
      console.warn('🧩 commentUrl dikirim:', commentUrl);
    }

    // Tangani 409 conflict
    if (res.status === 409) {
      console.log('[verifyComment] ⚠️ Conflict 409:', data.message);
      await saveDoneJob(jobId);
      return { verified: false, message: data.message };
    }

    if (!res.ok) {
      console.error('[verifyComment] ❌ HTTP Error:', res.status, data);
      return { verified: false, message: data.message || 'HTTP error' };
    }

    const verified = !!data.verified;
    const message = data.message || (verified ? 'comment verified' : 'verification failed');

    console.log(`[verifyComment] ✅ Result: verified=${verified}, message="${message}"`);

    log(
      `💬 Verifikasi komentar: ${verified ? '✅ Berhasil' : '❌ Gagal'} (${message})`,
      verified ? '#6f6' : '#f66'
    );

    return { verified, message };
  } catch (err) {
    console.error('[verifyComment] 💥 Exception:', err);
    log(`❌ Gagal verify comment: ${err.message}`, '#f66');
    return { verified: false, message: err.message };
  }
}

async function retweetsSync(jobId) {
  const url = `${API_BASE}/jobs/${jobId}/retweets/sync`;

  try {
    const headers = await getAuthHeaders();

    const res = await safeFetch(url, {
      method: 'POST',
      headers: {
        ...headers,
        'content-type': 'application/json',
      },
    });

    const data = await res.json().catch(() => ({}));
    const { ok = false, pid = null, inserted = 0, fetched = 0 } = data;

    if (ok) {
      log(`🔁 Retweet Sync Berhasil: pid=${pid}, inserted=${inserted}, fetched=${fetched}`, '#6f6');
    } else {
      log(`⚠️ Retweet Sync gagal: ${JSON.stringify(data)}`, '#f66');
    }

    return { ok, pid, inserted, fetched };
  } catch (err) {
    log(`❌ Gagal retweets sync: ${err.message}`, '#f66');
    return { ok: false, pid: null, inserted: 0, fetched: 0 };
  }
}

async function commentByUrl(tweetUrl, commentText) {
  if (!USERNAME_TWITTER) {
    log('❌ API key belum diset! Masukkan di atas.', '#f66');
    return null;
  }
  log(`💬 Membuka tweet target: ${tweetUrl}`, '#9cf');

  return new Promise((resolve) => {
    chrome.tabs.create({ url: tweetUrl }, async (tab) => {
      if (!tab || !tab.id) {
        log('❌ Tidak bisa membuka tab Twitter.', '#f66');
        return resolve(false);
      }

      const tabId = tab.id;
      const tweetId = tweetUrl.split('/').pop().split('?')[0];

      const inject = async (fn, args = []) => {
        try {
          const res = await chrome.scripting.executeScript({
            target: { tabId },
            func: fn,
            args,
          });
          return res?.[0]?.result;
        } catch {
          return null;
        }
      };

      try {
        // === 1️⃣ Pastikan tweet target dimuat
        let ready = false;
        for (let i = 0; i < 20; i++) {
          const found = await inject(
            (tweetId) => {
              const tweet = Array.from(
                document.querySelectorAll('article[data-testid="tweet"]')
              ).find((a) => a.innerHTML.includes(tweetId));
              if (tweet) {
                tweet.scrollIntoView({ behavior: 'instant', block: 'center' });
                return true;
              }
              window.scrollBy(0, window.innerHeight / 2);
              return false;
            },
            [tweetId]
          );

          if (found) {
            ready = true;
            break;
          }
          await new Promise((r) => setTimeout(r, 1000));
        }

        if (!ready) {
          log('⚠️ Tweet target tidak ditemukan (mungkin reply tersembunyi).', '#ff9');
          chrome.tabs.remove(tabId);
          return resolve(false);
        }

        log('✅ Tweet target berhasil dimuat.', '#6f6');

        // === 2️⃣ Klik tombol reply
        const clicked = await inject(
          (tweetId) => {
            const tweet = Array.from(
              document.querySelectorAll('article[data-testid="tweet"]')
            ).find((a) => a.innerHTML.includes(tweetId));
            if (!tweet) return { status: 'not_found' };

            const btn =
              tweet.querySelector('button[data-testid="reply"]') ||
              tweet.querySelector('div[data-testid="reply"]');
            if (!btn) return { status: 'no_reply' };

            btn.scrollIntoView({ behavior: 'instant', block: 'center' });
            btn.click();
            return { status: 'clicked' };
          },
          [tweetId]
        );

        if (clicked?.status !== 'clicked') {
          log('⚠️ Tombol reply tidak ditemukan.', '#ff9');
          chrome.tabs.remove(tabId);
          return resolve(false);
        }

        log('🟢 Popup reply terbuka, mengetik komentar...', '#0cf');
        await new Promise((r) => setTimeout(r, 4000));

        // === 3️⃣ Ketik komentar
        const typed = await inject(
          (commentText) => {
            const box = document.querySelector('div[role="textbox"]');
            if (!box) return { status: 'no_box' };
            box.focus();
            document.execCommand('insertText', false, commentText);
            return { status: 'typed' };
          },
          [commentText]
        );

        if (typed?.status !== 'typed') {
          log('⚠️ Gagal mengetik komentar.', '#ff9');
          chrome.tabs.remove(tabId);
          return resolve(false);
        }

        // === 4️⃣ Klik tombol kirim
        const sent = await inject(() => {
          const btn = Array.from(
            document.querySelectorAll(
              'button[data-testid="tweetButton"], button[data-testid="tweetButtonInline"]'
            )
          ).find((b) => b && !b.disabled);
          if (!btn) return { status: 'not_found' };
          btn.scrollIntoView({ behavior: 'instant', block: 'center' });
          btn.click();
          return { status: 'sent' };
        });

        if (sent?.status !== 'sent') {
          log('⚠️ Tombol kirim tidak ditemukan.', '#ff9');
          chrome.tabs.remove(tabId);
          return resolve(false);
        }

        // === 5️⃣ Tunggu toast "Your post was sent"
        log('⏳ Menunggu konfirmasi posting...', '#0cf');
        let commentUrl = null;
        for (let i = 0; i < 15; i++) {
          const toast = await inject(() => {
            const t = document.querySelector('[data-testid="toast"]');
            if (!t) return { status: 'none' };
            const msg = t.innerText.toLowerCase();
            const link = t.querySelector('a[href*="/status/"]');
            if (msg.includes('your post was sent'))
              return { status: 'sent', href: link ? link.getAttribute('href') : null };
            if (msg.includes('already said')) return { status: 'already' };
            return { status: 'pending' };
          });

          if (toast?.status === 'sent') {
            if (toast.href) {
              commentUrl = 'https://x.com' + toast.href;
              log(`✅ Komentar terkirim! Link: ${commentUrl}`, '#6f6');
              log('✅ Komentar berhasil dikirim!', '#6f6');
              break;
            } else {
              log('✅ Komentar terkirim (tanpa link toast)', '#6f6');
              break;
            }
          }

          if (toast?.status === 'already') {
            log('⚠️ Komentar sudah pernah dikirim sebelumnya.', '#ff9');
            break;
          }

          await new Promise((r) => setTimeout(r, 1500));
        }

        if (commentUrl) {
          chrome.tabs.remove(tabId);
          return resolve(commentUrl);
        }

        // === 6️⃣ Cek jika URL berubah jadi komentar sendiri
        const loc = await inject(() => window.location.href);
        if (loc.includes(`/${USERNAME_TWITTER}/status/`)) {
          log(`🔗 Link komentar langsung dari URL: ${loc}`, '#6f6');
          chrome.tabs.remove(tabId);
          return resolve(loc);
        }

        // === 7️⃣ Cari komentar sendiri di thread
        log(`🔎 Mencari komentar milik @${USERNAME_TWITTER} di thread...`, '#0cf');
        let foundLink = null;
        for (let i = 0; i < 3; i++) {
          const link = await inject(
            (USERNAME_TWITTER) => {
              const arts = Array.from(document.querySelectorAll('article[data-testid="tweet"]'));
              for (const a of arts) {
                const user = a.querySelector(`a[href*="/${USERNAME_TWITTER}"]`);
                const l = a.querySelector('a[href*="/status/"]');
                if (user && l) return l.href;
              }
              window.scrollBy(0, document.body.scrollHeight / 2);
              return null;
            },
            [USERNAME_TWITTER]
          );

          if (link) {
            foundLink = link;
            break;
          }
          await new Promise((r) => setTimeout(r, 2000));
        }

        if (foundLink) {
          log(`🔗 Komentar ditemukan di thread: ${foundLink}`, '#6f6');
          chrome.tabs.remove(tabId);
          return resolve(foundLink);
        }

        log('❌ Tidak dapat menemukan link komentar.', '#f66');
        chrome.tabs.remove(tabId);
        return resolve(false);
      } catch (err) {
        log(`❌ Error inject komentar: ${err.message}`, '#f66');
        try {
          chrome.tabs.remove(tabId);
        } catch {}
        resolve(false);
      }
    });
  });
}

function extractTagsFromText(tweetText) {
  /**
   * Ambil semua hashtag (#Something) dan token ($Something) dari teks tweet.
   * Acak urutannya bila lebih dari 3, dan ambil maksimal 3.
   * Kembalikan string seperti "#WURKMEME $WURK".
   */
  if (!tweetText) return '';

  const tags = tweetText.match(/([#$][A-Za-z0-9_]+)/g) || [];
  const uniqueTags = [...new Set(tags)];

  // Jika lebih dari 3, acak dan ambil 2–3 tag acak
  if (uniqueTags.length > 3) {
    // Fisher–Yates shuffle
    for (let i = uniqueTags.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [uniqueTags[i], uniqueTags[j]] = [uniqueTags[j], uniqueTags[i]];
    }

    // Ambil acak 2 atau 3 tag
    const count = Math.floor(Math.random() * 2) + 2; // 2–3
    return uniqueTags.slice(0, count).join(' ');
  }

  return uniqueTags.join(' ');
}

async function isAlreadyCommented(url, username, commentText) {
  try {
    const pageText = await fetch(url).then((r) => r.text());
    const snippet = commentText.slice(0, 20).toLowerCase();
    return (
      pageText.toLowerCase().includes(username.toLowerCase()) &&
      pageText.toLowerCase().includes(snippet)
    );
  } catch {
    return false;
  }
}

let isWorking = false;

async function autoLoop() {
  const mainTab = await getActiveTab();
  if (!mainTab) return log('⚠️ Tidak menemukan tab aktif untuk digunakan.', '#f99');

  STOP_FLAG = false;
  log('🚀 Mencari job baru...', '#9cf');

  while (!STOP_FLAG) {
    try {
      const jobIds = await getJobs(); // short_id[]
      const doneJobs = await getDoneJobs();
      const newJobIds = jobIds.filter((id) => !doneJobs.includes(id));

      if (!newJobIds.length) {
        log('⚠️ Tidak ada job baru ditemukan.', '#ff9');
        await delay(8000);

        continue;
      }

      log(`🎯 ${newJobIds.length} job baru ditemukan.`, '#9f9');

      // jalankan sequential untuk keamanan job-based (agar tidak tabrakan)
      for (const sid of newJobIds) {
        if (STOP_FLAG) break;
        isWorking = true; // kunci refresh
        await saveDoneJob(sid);

        const detail = await jobInfo(sid);
        const mainJob = detail?.job;
        if (!mainJob) {
          log(`⚠️ Lewati job ${sid} (data kosong)`, '#ff9');
          continue;
        }

        const type = (mainJob.job_type || '').toLowerCase();
        if (!['repost', 'repost_comment', 'comment'].includes(type)) {
          log(`⚠️ Lewati job ${sid} (tipe ${type})`, '#ff9');
          continue;
        }

        const reward = parseFloat(mainJob.reward_per_retweet_sol || 0);
        const snap = mainJob.tweet_snapshot || {};
        const handle = snap.authorHandle || '';
        const text = snap.text || '';
        const work_status = mainJob.work_status || 'unknown';
        const min_rank = parseFloat(mainJob.min_rank || 0);
        const cooldown = mainJob.cooldown_minutes || 0;
        const convoId = mainJob.conversation_id_str || snap.conversationId || '';
        const message = mainJob.message_markdown;

        if (
          (cooldown > 1400 && reward < 0.0002) ||
          min_rank > 1 ||
          ['completed', 'done'].includes(work_status)
        ) {
          log(
            `⚠️ SKIP Job ${sid} (rank=${min_rank}, cd=${cooldown}, reward=${reward.toFixed(
              6
            )}, status=${work_status})`,
            '#ff9'
          );
          isWorking = false; // buka kunci refresh
          continue;
        }

        if (type === 'repost') {
          await handleRepostJob(sid, mainJob);
          continue;
        }

        // gabungkan handler comment & repost_comment
        await handleCommentJob(sid, type, text, message);
      }

      if (!STOP_FLAG) {
        log('⏳ Menunggu 8 detik sebelum loop berikutnya...', '#ccc');
        isWorking = false; // buka kunci refresh
        await delay(8000);
      }
    } catch (err) {
      log(`⚠️ Error loop utama: ${err.message}`, '#f99');
      await delay(5000);
    }
  }

  log('🛑 Loop dihentikan.', '#f66');
}

async function manualJob(sid) {
  await saveDoneJob(sid);
  isWorking = true; // kunci refresh

  const detail = await jobInfo(sid);
  const mainJob = detail?.job;

  if (!mainJob) {
    log(`⚠️ Lewati job ${sid} (data kosong)`, '#ff9');
    return;
  }

  const type = (mainJob.job_type || '').toLowerCase();
  if (!['repost', 'repost_comment', 'comment'].includes(type)) {
    log(`⚠️ Lewati job ${sid} (tipe ${type})`, '#ff9');
    return;
  }

  const reward = parseFloat(mainJob.reward_per_retweet_sol || 0);
  const snap = mainJob.tweet_snapshot || {};
  const handle = snap.authorHandle || '';
  const text = snap.text || '';
  const work_status = mainJob.work_status || 'unknown';
  const min_rank = parseFloat(mainJob.min_rank || 0);
  const cooldown = parseFloat(mainJob.cooldown_minutes || 0);
  const convoId = mainJob.conversation_id_str || snap.conversationId || '';
  const message = mainJob.message_markdown || '';

  if (
    (cooldown > 1400 && reward < 0.0002) ||
    min_rank > 1 ||
    ['completed', 'done'].includes(work_status)
  ) {
    log(
      `⚠️ SKIP Job ${sid} (rank=${min_rank}, cd=${cooldown}, reward=${reward.toFixed(
        6
      )}, status=${work_status})`,
      '#ff9'
    );
    return;
  }

  if (type === 'repost') {
    await handleRepostJob(sid, mainJob);
    return;
  }

  // gabungkan handler comment & repost_comment
  await handleCommentJob(sid, type, text, message);
}

// =============== HANDLERS ===============

async function handleRepostJob(sid, job) {
  let targetUrl = '';

  log(`🧩 Jalankan captcha untuk job ${sid}`, '#9cf');
  const success = await runCaptcha(job);
  if (success) {
    targetUrl = await getRepostUrl(sid);
  }

  if (targetUrl) {
    log(`🔁 Retweet ${targetUrl}`, '#6f6');
    const success = await retweetByUrl(targetUrl);
    if (success) await openAndCloseJobTab(sid);
    isWorking = false; // buka kunci refresh
  } else {
    log(`⚠️ Gagal menemukan URL tweet untuk job ${sid}`, '#ff9');
  }
}

async function handleCommentJob(sid, type, text, message) {
  const ack = await ackJob(sid);
  if (!ack) return log(`⚠️ Ack gagal untuk job ${sid}`, '#ff9');

  const url = await getPostUrl(sid);
  if (!url) return log(`⚠️ Tidak ada URL post untuk job ${sid}`, '#ff9');

  const stored = await new Promise((resolve) =>
    chrome.storage.local.get(['TWITTER_USERNAME'], (r) => resolve(r || {}))
  );
  const username = stored.TWITTER_USERNAME || 'unknown_user';
  const tag = extractTagsFromText(text) || '';

  let msg = await generateCommentv2(message, text);

  const finalComment = `${msg} ${tag}`.trim();
  log(`💬 Komentar ke ${url} dengan @${username}`, '#9cf');

  const urlComment = await commentByUrl(url, finalComment, username);
  if (!urlComment) return log(`⚠️ Komentar gagal dikirim untuk job ${sid}`, '#ff9');
  console.log('ini ' + urlComment);

  const verify = await verifyComment(sid, urlComment);
  if (
    verify?.message?.includes('max completions') ||
    verify?.message?.includes('already participating')
  ) {
    log(`⚠️ Lewati job ${sid} (409 Conflict: ${verify.message})`, '#ff9');
    return;
  }

  if (verify?.verified) {
    const success = await retweetByUrl(url);
    if (success) {
      if (type === 'repost_comment') await retweetsSync(sid);
      await openAndCloseJobTab(sid);
    }
    isWorking = false; // buka kunci refresh
  } else {
    log(`❌ Verifikasi komentar gagal untuk job ${sid}`, '#f66');
  }
}

// 🕒 helper delay
function delay(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// 🪟 buka tab job dan tutup setelah 15 detik
async function openAndCloseJobTab(sid) {
  const tab = await chrome.tabs.create({ url: `https://wurk.fun/job/${sid}` });
  await delay(15000);
  try {
    chrome.tabs.remove(tab.id);
  } catch (e) {
    log(`⚠️ Gagal menutup tab job ${sid}: ${e.message}`, '#ff9');
  }
}

// ====================================================
// 🌐 Auto-Check VPN (Play otomatis + reload ke URL tetap setiap 30 detik)
// ====================================================

function checkAndPlay() {
  // Ambil tombol utama (yang memiliki class .play-button)
  const btn = document.querySelector('.play-button');

  if (!btn) {
    console.log('⚠️ Tombol play tidak ditemukan di halaman.');
    return;
  }

  // Deteksi apakah tombol sudah dalam mode playing
  const isPlaying = btn.classList.contains('play-button--playing');

  if (!isPlaying) {
    btn.scrollIntoView({ behavior: 'smooth', block: 'center' });
    btn.click();
    console.log('▶️ Tombol belum play — sekarang sudah diklik.');
  } else {
    console.log('⏸️ Tombol sudah dalam mode playing, tidak diklik lagi.');
  }
}

async function openVpn() {
  setInterval(async () => {
    const tab = await chrome.tabs.create({
      url: `chrome-extension://eppiocemhmnlbhjplcgkofciiegomcon/popup/index.html`,
    });

    checkAndPlay();
    await delay(15000);
    try {
      chrome.tabs.remove(tab.id);
    } catch (e) {
      log(`⚠️ Gagal menutup tab job : ${e.message}`, '#ff9');
    }
  }, 30000);
}

async function loadStoredKeys() {
  chrome.storage.local.get(['TWITTER_USER'], (r) => {
    if (r.TWITTER_USER) {
      TWITTER_USER = r.TWITTER_USER;
      const el = document.getElementById('twitterUser');
      if (el) el.value = TWITTER_USER;
      log('✅ Username Twitter dimuat dari storage.', '#6f6');
    }
  });
}

loadStoredKeys();

// Twitter Username
document.getElementById('username').addEventListener('click', async () => {
  const uname = document.getElementById('twitterUser').value.trim();
  if (!uname) return alert('Masukkan Username Twitter!');
  USERNAME_TWITTER = uname;
  await chrome.storage.local.set({ USERNAME_TWITTER: uname });
  log('👤 Username Twitter disimpan.', '#6f6');
});

// Load nilai tersimpan saat panel dibuka
chrome.storage.local.get(['USERNAME_TWITTER'], (r) => {
  if (r.USERNAME_TWITTER) {
    USERNAME_TWITTER = r.USERNAME_TWITTER;
    document.getElementById('twitterUser').value = USERNAME_TWITTER;
    log('✅ Username Twitter dimuat dari storage.', '#6f6');
  }
});

document.getElementById('manualRt').addEventListener('click', async () => {
  const url = document.getElementById('manualUrl').value.trim();
  if (!url) return alert('Masukkan URL tweet!');
  await retweetByUrl(url);
});

toggleBtn.addEventListener('click', () => {
  if (STOP_FLAG) {
    STOP_FLAG = false;
    toggleBtn.textContent = 'Stop';
    toggleBtn.classList.add('running');
    autoLoop();
    openVpn();
    // if (!isWorking) {
    //   autoRefreshActiveTab(181100);
    // }
  } else {
    STOP_FLAG = true;
    toggleBtn.textContent = 'Mulai';
    toggleBtn.classList.remove('running');
    log('⏸️ Dihentikan oleh pengguna.', '#ff9');
  }
});

// ====================================================
// 📦 Import JSON job selesai
// ====================================================
const fileInput = document.getElementById('fileInput');
document.getElementById('import').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const text = await file.text();
    const ids = JSON.parse(text);
    if (!Array.isArray(ids)) return log('❌ File tidak valid.', '#f66');
    const { done_jobs = [] } = await chrome.storage.local.get('done_jobs');
    const merged = Array.from(new Set([...done_jobs, ...ids]));
    await chrome.storage.local.set({ done_jobs: merged });
    log(`✅ Import berhasil! Total: ${merged.length}`, '#6f6');
  } catch (err) {
    log('❌ Gagal baca file JSON: ' + err.message, '#f66');
  } finally {
    e.target.value = '';
  }
});

// ====================================================
// 🔄 Auto Refresh Tab Aktif
// ====================================================
async function autoRefreshActiveTab(delay = 600000) {
  while (!STOP_FLAG) {
    await delayFn(delay);
    if (isWorking) continue; // 🛡️ jangan refresh saat sedang kerja
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.id) {
      log(`🔄 Refreshing tab aktif (${tab.url})...`, '#9cf');
      chrome.tabs.reload(tab.id);
    }
  }
}

const delayFn = (ms) => new Promise((r) => setTimeout(r, ms));

document.getElementById('manualComment').addEventListener('click', async () => {
  const commentInput = document.getElementById('commentText');
  const commentUrl = document.getElementById('commentUrl').value.trim();
  const username = document.getElementById('twitterUser').value.trim();
  const logEl = document.getElementById('log');

  const commentText = commentInput.value.trim();
  if (!commentText) {
    logEl.textContent += '❌ Masukkan teks komentar terlebih dahulu.\n';
    return;
  }

  logEl.textContent += `🧠 Menghasilkan komentar otomatis via Puter...\n`;

  try {
    const res = await puter.ai.chat(
      `Make a positive, natural, and polite comment to this tweet: "${commentText}"`
    );

    const generated =
      res.output ||
      res.message?.content ||
      res.choices?.[0]?.message?.content ||
      JSON.stringify(res);

    logEl.textContent += `💬 Hasil AI: ${generated}\n`;
    logEl.textContent += `💬 Menjalankan komentar manual ke ${commentUrl} dengan @${username}..\n`;
    const commentLink = await commentByUrl(commentUrl, generated, USERNAME_TWITTER);

    if (commentLink && typeof commentLink === 'string') {
      log(`✅ Komentar berhasil dikirim! Link: ${commentLink}`, '#6f6');
    } else {
      log('❌ Gagal mengirim komentar.', '#f66');
    }
  } catch (err) {
    logEl.textContent += `❌ Gagal menggunakan Puter: ${err.message}\n`;
  }
});

// reload
// === Manual Job Trigger ===
const jobIdInput = document.getElementById('jobIdInput');
const runJobBtn = document.getElementById('runJob');

if (runJobBtn) {
  runJobBtn.addEventListener('click', async () => {
    const sid = jobIdInput.value.trim();
    if (!sid) {
      log('❌ Masukkan Job ID terlebih dahulu!', '#ff6666');
      return;
    }

    log(`🚀 Menjalankan manualJob(${sid})...`, '#6cf');

    try {
      await manualJob(sid);
      log(`✅ Job ${sid} selesai diproses.`, '#2fff8f');
    } catch (err) {
      log(`❌ Gagal menjalankan Job ${sid}: ${err.message}`, '#ff3366');
    }
  });
}
