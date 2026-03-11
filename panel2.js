import Api from './api/api.js';
import { generateCommentv2 } from './api/comment.js';
import Jobs from './api/jobs.js';
import Twitter from './api/twitter.js';
import { delay } from './utils/delay.js';
import Log from './utils/log.js';
import { getActiveTab } from './utils/tab.js';
const twitter = new Twitter();
const api = new Api();
const log = new Log();
const job = new Jobs();

loadStoredKeys();

const toggleBtn = document.getElementById('toggleRun');
log.log('🔧 Wurk Panel v1.2 loaded', '#aaa');
let isWorking = false;

async function autoLoop() {
  const mainTab = await getActiveTab();
  if (!mainTab) return log.log('⚠️ Tidak menemukan tab aktif untuk digunakan.', '#f99');

  api.STOP_FLAG = false;
  log.log('🚀 Mencari job baru...', '#9cf');

  while (!api.STOP_FLAG) {
    try {
      const jobIds = await api.getJobs(); // short_id[]
      const doneJobs = await job.getDoneJobs();
      const newJobIds = jobIds.filter((id) => !doneJobs.includes(id));

      if (!newJobIds.length) {
        log.log('⚠️ Tidak ada job baru ditemukan.', '#ff9');
        await delay(8000);

        continue;
      }

      log.log(`🎯 ${newJobIds.length} job baru ditemukan.`, '#9f9');

      // jalankan sequential untuk keamanan job-based (agar tidak tabrakan)
      for (const sid of newJobIds) {
        if (api.STOP_FLAG) break;
        isWorking = true; // kunci refresh
        await job.saveDoneJob(sid);

        const detail = await api.jobInfo(sid);
        const mainJob = detail?.job;
        if (!mainJob) {
          log.log(`⚠️ Lewati job ${sid} (data kosong)`, '#ff9');
          continue;
        }

        const type = (mainJob.job_type || '').toLowerCase();
        if (!['repost', 'repost_comment', 'comment'].includes(type)) {
          log.log(`⚠️ Lewati job ${sid} (tipe ${type})`, '#ff9');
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
          log.log(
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

      if (!api.STOP_FLAG) {
        log.log('⏳ Menunggu 8 detik sebelum loop berikutnya...', '#ccc');
        isWorking = false; // buka kunci refresh
        await delay(8000);
      }
    } catch (err) {
      log.log(`⚠️ Error loop utama: ${err.message}`, '#f99');
      await delay(5000);
    }
  }

  log.log('🛑 Loop dihentikan.', '#f66');
}

async function manualJob(sid) {
  await job.saveDoneJob(sid);
  isWorking = true; // kunci refresh

  const detail = await api.jobInfo(sid);
  const mainJob = detail?.job;

  if (!mainJob) {
    log.log(`⚠️ Lewati job ${sid} (data kosong)`, '#ff9');
    return;
  }

  const type = (mainJob.job_type || '').toLowerCase();
  if (!['repost', 'repost_comment', 'comment'].includes(type)) {
    log.log(`⚠️ Lewati job ${sid} (tipe ${type})`, '#ff9');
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
    log.log(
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

async function handleRepostJob(sid, job) {
  let targetUrl = '';

  log.log(`🧩 Jalankan captcha untuk job ${sid}`, '#9cf');
  const success = await api.runCaptcha(job);
  if (success) {
    targetUrl = await api.getRepostUrl(sid);
  }

  if (targetUrl) {
    log.log(`🔁 Retweet ${targetUrl}`, '#6f6');
    const success = await twitter.retweetByUrl(targetUrl);
    if (success) await openAndCloseJobTab(sid);
    isWorking = false; // buka kunci refresh
  } else {
    log.log(`⚠️ Gagal menemukan URL tweet untuk job ${sid}`, '#ff9');
  }
}

async function handleCommentJob(sid, type, text, message) {
  const ack = await api.ackJob(sid);
  if (!ack) return log.log(`⚠️ Ack gagal untuk job ${sid}`, '#ff9');

  const url = await api.getPostUrl(sid);
  if (!url) return log.log(`⚠️ Tidak ada URL post untuk job ${sid}`, '#ff9');

  const stored = await new Promise((resolve) =>
    chrome.storage.local.get(['TWITTER_USERNAME'], (r) => resolve(r || {}))
  );
  const username = stored.TWITTER_USERNAME || 'unknown_user';
  const tag = twitter.extractTagsFromText(text) || '';

  let msg = await generateCommentv2(message, text);
  if (!msg) return log.log(`⚠️ Komentar gagal dikirim untuk job ${sid}`, '#ff9');

  const finalComment = `${msg} ${tag}`.trim();
  log.log(`💬 Komentar ke ${url} dengan @${username}`, '#9cf');

  const urlComment = await twitter.commentByUrl(url, finalComment, username);
  if (!urlComment) return log.log(`⚠️ Komentar gagal dikirim untuk job ${sid}`, '#ff9');
  console.log('ini ' + urlComment);

  const verify = await api.verifyComment(sid, urlComment);
  if (
    verify?.message?.includes('max completions') ||
    verify?.message?.includes('already participating')
  ) {
    log.log(`⚠️ Lewati job ${sid} (409 Conflict: ${verify.message})`, '#ff9');
    return;
  }

  if (verify?.verified) {
    const success = await twitter.retweetByUrl(url);
    if (success) {
      if (type === 'repost_comment') await api.retweetsSync(sid);
      await openAndCloseJobTab(sid);
    }
    isWorking = false; // buka kunci refresh
  } else {
    log.log(`❌ Verifikasi komentar gagal untuk job ${sid}`, '#f66');
  }
}

async function openAndCloseJobTab(sid) {
  const tab = await chrome.tabs.create({ url: `https://wurk.fun/job/${sid}` });
  await delay(15000);
  try {
    chrome.tabs.remove(tab.id);
  } catch (e) {
    log.log(`⚠️ Gagal menutup tab job ${sid}: ${e.message}`, '#ff9');
  }
}

// ====================================================
// 🌐 Auto-Check VPN (Play otomatis + reload ke URL tetap setiap 30 detik)
// ====================================================
async function openWurk() {
  const EXT_URL = 'https://wurk.fun/profile';

  // Jalankan loop tiap 30 detik
  setInterval(async () => {
    if (api.STOP_FLAG) return; // hentikan loop jika Stop ditekan

    try {
      const tabs = await chrome.tabs.query({});
      let vpnTab = tabs.find((t) => t.url && t.url.startsWith(EXT_URL));

      // Jika belum ada tab ekstensi → buat baru
      if (!vpnTab) {
        log.log('🌐 Membuka tab wurk baru...', '#9cf');
        vpnTab = await chrome.tabs.create({ url: EXT_URL, active: false });
        await delay(5000); // beri waktu loading
      } else {
        // Kalau sudah ada → paksa reload ke halaman popup utama
        await chrome.tabs.update(vpnTab.id, { url: EXT_URL });
        log.log(`♻️ Reload tab wurk (${vpnTab.id}) ke halaman utama...`, '#9cf');
        await delay(5000); // tunggu selesai load
      }
    } catch (err) {
      log.log(`❌ Gagal auto-play VPN: ${err.message}`, '#f66');
    }
  }, 60000); // setiap 30 detik
}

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
  }, 60000);
}

async function loadStoredKeys() {
  chrome.storage.local.get(['USERNAME_TWITTER'], (r) => {
    if (r.USERNAME_TWITTER) {
      twitter.USERNAME_TWITTER = r.USERNAME_TWITTER;
      const el = document.getElementById('twitterUser');
      if (el) el.value = twitter.USERNAME_TWITTER;
      log.log(`✅ Username Twitter dimuat dari storage ${r.USERNAME_TWITTER}`, '#6f6');
    }
  });
}

// Twitter Username
document.getElementById('username').addEventListener('click', async () => {
  const uname = document.getElementById('twitterUser').value.trim();
  if (!uname) return alert('Masukkan Username Twitter!');
  twitter.USERNAME_TWITTER = uname;
  await chrome.storage.local.set({ USERNAME_TWITTER: uname });
  log.log('👤 Username Twitter disimpan.', '#6f6');
});

// Load nilai tersimpan saat panel dibuka
chrome.storage.local.get(['USERNAME_TWITTER'], (r) => {
  if (r.USERNAME_TWITTER) {
    twitter.USERNAME_TWITTER = r.USERNAME_TWITTER;
    document.getElementById('twitterUser').value = twitter.USERNAME_TWITTER;
    log.log(`✅ Username Twitter dimuat dari storage ${r.USERNAME_TWITTER}`, '#6f6');
  }
});

document.getElementById('manualRt').addEventListener('click', async () => {
  const url = document.getElementById('manualUrl').value.trim();
  if (!url) return alert('Masukkan URL tweet!');
  await twitter.retweetByUrl(url);
});

toggleBtn.addEventListener('click', () => {
  if (api.STOP_FLAG) {
    api.STOP_FLAG = false;
    toggleBtn.textContent = 'Stop';
    toggleBtn.classList.add('running');
    autoLoop();
    openVpn();
    openWurk();
    // if (!isWorking) {
    //   autoRefreshActiveTab(181100);
    // }
  } else {
    api.STOP_FLAG = true;
    toggleBtn.textContent = 'Mulai';
    toggleBtn.classList.remove('running');
    log.log('⏸️ Dihentikan oleh pengguna.', '#ff9');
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
    log.log(`✅ Import berhasil! Total: ${merged.length}`, '#6f6');
  } catch (err) {
    log.log('❌ Gagal baca file JSON: ' + err.message, '#f66');
  } finally {
    e.target.value = '';
  }
});

// ====================================================
// 🔄 Auto Refresh Tab Aktif
// ====================================================
async function autoRefreshActiveTab(delay = 600000) {
  while (!api.STOP_FLAG) {
    await delayFn(delay);
    if (isWorking) continue; // 🛡️ jangan refresh saat sedang kerja
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.id) {
      log.log(`🔄 Refreshing tab aktif (${tab.url})...`, '#9cf');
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
    const commentLink = await twitter.commentByUrl(commentUrl, generated, twitter.USERNAME_TWITTER);

    if (commentLink && typeof commentLink === 'string') {
      log.log(`✅ Komentar berhasil dikirim! Link: ${commentLink}`, '#6f6');
    } else {
      log.log('❌ Gagal mengirim komentar.', '#f66');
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
      log.log('❌ Masukkan Job ID terlebih dahulu!', '#ff6666');
      return;
    }

    log.log(`🚀 Menjalankan manualJob(${sid})...`, '#6cf');

    try {
      await manualJob(sid);
      log.log(`✅ Job ${sid} selesai diproses.`, '#2fff8f');
    } catch (err) {
      log.log(`❌ Gagal menjalankan Job ${sid}: ${err.message}`, '#ff3366');
    }
  });
}
