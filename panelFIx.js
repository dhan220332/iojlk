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

const toggleBtn = document.getElementById('toggleRun');
log.log('🔧 Wurk Panel v1.2 (Optimized + Safeguards) loaded', '#aaa');
let isWorking = false;
let vpnEnabled = false;

// ----------------- Utility helpers -----------------

// safe chrome.storage.local.get wrapper (works in MV3 if promise API available)
const storageGet = async (keys) => {
  if (chrome?.storage?.local?.get.length === 1) {
    // promise-based
    return await chrome.storage.local.get(keys);
  }
  // fallback to callback style
  return await new Promise((res) => chrome.storage.local.get(keys, res));
};

const storageSet = async (obj) => {
  if (chrome?.storage?.local?.set.length === 1) {
    return await chrome.storage.local.set(obj);
  }
  return await new Promise((res) => chrome.storage.local.set(obj, res));
};

loadStoredKeys();

// ----------------- MAIN AUTO LOOP -----------------
async function autoLoop() {
  const mainTab = await getActiveTab();
  if (!mainTab) return log.log('⚠️ Tidak menemukan tab aktif untuk digunakan.', '#f99');

  api.STOP_FLAG = false;
  log.log('🚀 Mencari job baru...', '#9cf');

  while (!api.STOP_FLAG) {
    try {
      const jobIds = await api.getJobs();
      const doneJobs = await job.getDoneJobs();
      const newJobIds = (jobIds || []).filter((id) => !doneJobs.includes(id));

      if (!newJobIds.length) {
        log.log('⚠️ Tidak ada job baru ditemukan.', '#ff9');
        await delay(8000);
        continue;
      }

      log.log(`🎯 ${newJobIds.length} job baru ditemukan.`, '#9f9');

      for await (const sid of newJobIds) {
        if (api.STOP_FLAG) break;
        isWorking = true;
        window._lastWorking = Date.now();

        try {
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
          const work_status = mainJob.work_status || 'unknown';
          const min_rank = parseFloat(mainJob.min_rank || 0);
          const cooldown = mainJob.cooldown_minutes || 0;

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
            continue;
          }

          if (type === 'repost') {
            await handleRepostJob(sid, mainJob);
          } else {
            await handleCommentJob(sid, type, snap.text || '', mainJob.message_markdown);
          }
        } catch (err) {
          log.log(`⚠️ Error pada job ${sid}: ${err.message}`, '#f99');
        } finally {
          isWorking = false;
          window._lastWorking = Date.now();
        }
      }

      if (!api.STOP_FLAG) {
        log.log('⏳ Menunggu 8 detik sebelum loop berikutnya...', '#ccc');
        await delay(8000);
      }
    } catch (err) {
      log.log(`⚠️ Error loop utama: ${err.message}`, '#f99');
      await delay(5000);
    }
  }

  log.log('🛑 Loop dihentikan.', '#f66');
}

// ----------------- MANUAL JOB -----------------
async function manualJob(sid) {
  await job.saveDoneJob(sid);
  isWorking = true;
  window._lastWorking = Date.now();

  try {
    const detail = await api.jobInfo(sid);
    const mainJob = detail?.job;
    if (!mainJob) return log.log(`⚠️ Lewati job ${sid} (data kosong)`, '#ff9');

    const type = (mainJob.job_type || '').toLowerCase();
    if (!['repost', 'repost_comment', 'comment'].includes(type)) {
      log.log(`⚠️ Lewati job ${sid} (tipe ${type})`, '#ff9');
      return;
    }

    const reward = parseFloat(mainJob.reward_per_retweet_sol || 0);
    const work_status = mainJob.work_status || 'unknown';
    const min_rank = parseFloat(mainJob.min_rank || 0);
    const cooldown = parseFloat(mainJob.cooldown_minutes || 0);

    if (
      (cooldown > 1400 && reward < 0.00015) ||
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

    if (type === 'repost') await handleRepostJob(sid, mainJob);
    else
      await handleCommentJob(
        sid,
        type,
        mainJob.tweet_snapshot?.text || '',
        mainJob.message_markdown
      );
  } catch (err) {
    log.log(`⚠️ Error manualJob ${sid}: ${err.message}`, '#f99');
  } finally {
    isWorking = false;
    window._lastWorking = Date.now();
  }
}

// ----------------- JOB HANDLERS -----------------
async function handleRepostJob(sid, jobData) {
  log.log(`🧩 Jalankan captcha untuk job ${sid}`, '#9cf');

  try {
    const success = await api.runCaptcha(jobData);
    const targetUrl = success ? await api.getRepostUrl(sid) : '';

    if (!targetUrl) {
      log.log(`⚠️ Gagal menemukan URL tweet untuk job ${sid}`, '#ff9');
      return;
    }

    log.log(`🔁 Retweet ${targetUrl}`, '#6f6');

    try {
      const rtSuccess = await twitter.retweetByUrl(targetUrl);
      if (rtSuccess) await openAndCloseJobTab(sid);
    } catch (err) {
      log.log(`❌ Retweet gagal (${err.message})`, '#f66');
    }
  } catch (err) {
    log.log(`⚠️ handleRepostJob error: ${err.message}`, '#f99');
  } finally {
    isWorking = false;
  }
}

// ----------------- TAB CONTROL -----------------
async function openAndCloseJobTab(sid) {
  try {
    const tab = await chrome.tabs.create({ url: `https://wurk.fun/job/${sid}` });
    await delay(15000);
    try {
      await chrome.tabs.remove(tab.id);
    } catch (e) {
      log.log(`⚠️ Gagal menutup tab job ${sid}: ${e.message}`, '#ff9');
    }
  } catch (err) {
    log.log(`⚠️ openAndCloseJobTab error: ${err.message}`, '#f99');
  }
}

// ----------------- WURK & VPN CONTROL -----------------
async function openWurk() {
  const EXT_URL = 'https://wurk.fun/profile';
  // run every 60s, but skip when working or stopped
  const intervalId = setInterval(async () => {
    if (api.STOP_FLAG || isWorking) return;
    try {
      const tabs = await chrome.tabs.query({});
      let vpnTab = tabs.find((t) => t.url && t.url.startsWith(EXT_URL));
      if (!vpnTab) {
        log.log('🌐 Membuka tab wurk baru...', '#9cf');
        vpnTab = await chrome.tabs.create({ url: EXT_URL, active: false });
        await delay(5000);
        // try to click play in that tab via content script messaging (if available)
        try {
          chrome.scripting.executeScript({
            target: { tabId: vpnTab.id },
            func: () => {
              const btn = document.querySelector('.play-button');
              if (btn && !btn.classList.contains('play-button--playing')) btn.click();
            },
          });
        } catch (e) {
          // ignore - optional if extension can't inject
        }
      } else {
        await chrome.tabs.update(vpnTab.id, { url: EXT_URL });
        log.log(`♻️ Reload tab wurk (${vpnTab.id})...`, '#9cf');
        await delay(5000);
      }
    } catch (err) {
      log.log(`❌ Gagal auto-play Wurk: ${err.message}`, '#f66');
    }
  }, 600000);

  // store interval id so it can be cleared if needed
  openWurk._interval = intervalId;
}

function openVpn() {
  // Hentikan interval lama
  if (openVpn._interval) clearInterval(openVpn._interval);

  const run = async () => {
    if (!vpnEnabled) return; // Jika OFF → tidak jalan
    if (api.STOP_FLAG || isWorking) return;

    try {
      const tab = await chrome.tabs.create({
        url: 'chrome-extension://eppiocemhmnlbhjplcgkofciiegomcon/popup/index.html',
        active: false,
      });

      await delay(15000);

      try {
        await chrome.tabs.remove(tab.id);
      } catch (e) {
        log.log(`⚠️ Gagal menutup tab vpn : ${e.message}`, '#ff9');
      }
    } catch (err) {
      log.log(`❌ openVpn error: ${err.message}`, '#f66');
    }
  };

  // Interval 75 detik
  openVpn._interval = setInterval(run, 75000);

  log.log('🔐 Auto-open VPN aktif.', '#9cf');
}

// async function openVpn() {
//   // run every 60s but skip when working or stopped
//   const intervalId = setInterval(async () => {
//     if (api.STOP_FLAG || isWorking) return;
//     try {
//       const tab = await chrome.tabs.create({
//         url: `chrome-extension://eppiocemhmnlbhjplcgkofciiegomcon/popup/index.html`,
//       });

//       await delay(15000);
//       try {
//         await chrome.tabs.remove(tab.id);
//       } catch (e) {
//         log.log(`⚠️ Gagal menutup tab vpn : ${e.message}`, '#ff9');
//       }
//     } catch (err) {
//       log.log(`❌ openVpn error: ${err.message}`, '#f66');
//     }
//   }, 75000);

//   openVpn._interval = intervalId;
// }

// ----------------- STORAGE & EVENTS -----------------
async function loadStoredKeys() {
  try {
    const { USERNAME_TWITTER } = await storageGet('USERNAME_TWITTER');
    if (USERNAME_TWITTER) {
      twitter.USERNAME_TWITTER = USERNAME_TWITTER;
      const el = document.getElementById('twitterUser');
      if (el) el.value = USERNAME_TWITTER;
      log.log(`✅ Username Twitter dimuat dari storage ${USERNAME_TWITTER}`, '#6f6');
    }
  } catch (err) {
    log.log(`⚠️ loadStoredKeys error: ${err.message}`, '#f99');
  }
}

document.getElementById('username').addEventListener('click', async () => {
  const uname = document.getElementById('twitterUser').value.trim();
  if (!uname) return alert('Masukkan Username Twitter!');
  twitter.USERNAME_TWITTER = uname;
  await storageSet({ USERNAME_TWITTER: uname });
  log.log('👤 Username Twitter disimpan.', '#6f6');
});

(async () => {
  try {
    const r = await storageGet('USERNAME_TWITTER');
    if (r.USERNAME_TWITTER) {
      twitter.USERNAME_TWITTER = r.USERNAME_TWITTER;
      const el = document.getElementById('twitterUser');
      if (el) el.value = r.USERNAME_TWITTER;
      log.log(`✅ Username Twitter dimuat dari storage ${r.USERNAME_TWITTER}`, '#6f6');
    }
  } catch (e) {
    // ignore
  }
})();

document.getElementById('manualRt').addEventListener('click', async () => {
  const url = document.getElementById('manualUrl').value.trim();
  if (!url) return alert('Masukkan URL tweet!');
  try {
    await twitter.retweetByUrl(url);
  } catch (err) {
    log.log(`❌ manualRt failed: ${err.message}`, '#f66');
  }
});

toggleBtn.addEventListener('click', () => {
  if (api.STOP_FLAG) {
    api.STOP_FLAG = false;
    toggleBtn.textContent = 'Stop';
    toggleBtn.classList.add('running');
    autoLoop();
    // openVpn();
    openWurk();
  } else {
    api.STOP_FLAG = true;
    toggleBtn.textContent = 'Mulai';
    toggleBtn.classList.remove('running');
    log.log('⏸️ Dihentikan oleh pengguna.', '#ff9');
    // clear intervals if any
    // if (openVpn._interval) clearInterval(openVpn._interval);
    // if (openWurk._interval) clearInterval(openWurk._interval);
  }
});

// ----------------- IMPORT JOB JSON -----------------
const fileInput = document.getElementById('fileInput');
document.getElementById('import').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const text = await file.text();
    const ids = JSON.parse(text);
    if (!Array.isArray(ids)) return log.log('❌ File tidak valid.', '#f66');
    const stored = await storageGet('done_jobs');
    const done_jobs = stored.done_jobs || [];
    const merged = Array.from(new Set([...done_jobs, ...ids]));
    await storageSet({ done_jobs: merged });
    log.log(`✅ Import berhasil! Total: ${merged.length}`, '#6f6');
  } catch (err) {
    log.log('❌ Gagal baca file JSON: ' + err.message, '#f66');
  } finally {
    e.target.value = '';
  }
});

async function handleCommentJob(sid, type, text, message) {
  try {
    const ack = await api.ackJob(sid);
    if (!ack) return log.log(`⚠️ Ack gagal untuk job ${sid}`, '#ff9');

    const url = await api.getPostUrl(sid);
    if (!url) return log.log(`⚠️ Tidak ada URL post untuk job ${sid}`, '#ff9');

    const storage = await storageGet('USERNAME_TWITTER');
    const username = storage.USERNAME_TWITTER || 'unknown_user';
    const tag = (await twitter.extractTagsFromText(text)) || '';
    const msg = await generateCommentv2(message, text);

    if (!msg) return log.log(`⚠️ Komentar gagal dikirim untuk job ${sid}`, '#ff9');

    const finalComment = `${msg} ${tag}`.trim();
    log.log(`💬 Komentar ke ${url} dengan @${username}`, '#9cf');

    let urlComment;
    try {
      urlComment = await twitter.commentByUrl(url, finalComment, username);
    } catch (err) {
      log.log(`❌ Gagal commentByUrl: ${err.message}`, '#f66');
      return;
    }
    if (!urlComment) return log.log(`⚠️ Komentar gagal dikirim untuk job ${sid}`, '#ff9');

    const verify = await api.verifyComment(sid, urlComment);
    if (
      verify?.message?.includes('max completions') ||
      verify?.message?.includes('already participating')
    )
      return log.log(`⚠️ Lewati job ${sid} (409 Conflict: ${verify.message})`, '#ff9');
    let success = await twitter.retweetByUrl(url);
    if (verify?.verified) {
      // success = await twitter.retweetByUrl(url);
      if (success && type === 'repost_comment') {
        await api.retweetsSync(sid);
      }
      await openAndCloseJobTab(sid);
    } else {
      log.log(`❌ Verifikasi komentar gagal untuk job ${sid}`, '#f66');
    }
  } catch (err) {
    log.log(`⚠️ handleCommentJob error: ${err.message}`, '#f99');
  } finally {
    isWorking = false;
  }
}

document.getElementById('manualComment').addEventListener('click', async () => {
  const commentInput = document.getElementById('commentText');
  const commentUrl = document.getElementById('commentUrl').value.trim();
  const logEl = document.getElementById('log');
  const commentText = commentInput.value.trim();

  if (!commentText) return (logEl.textContent += '❌ Masukkan teks komentar terlebih dahulu.\n');

  logEl.textContent += '🧠 Menghasilkan komentar otomatis via Puter...\n';
  try {
    // Pastikan hasil Puter di-`await` sepenuhnya
    // const res = await puter.ai.chat(
    //   `Make a positive, natural, and polite comment to this tweet: "${commentText}"`
    // );

    const comment = await generateCommentv2(commentText, 'nothing');
    log.log(comment);
    // let generated =
    //   (await res?.output) ||
    //   (await res?.message?.content) ||
    //   (await res?.choices?.[0]?.message?.content) ||
    //   (await res?.choices?.[0]?.text) ||
    //   (await res?.generated_text) ||
    //   (await res?.outputs?.[0]?.generated_text) ||
    //   (await res?.data?.[0]?.generated_text) ||
    //   '';

    // // Bersihkan hasil agar tidak berupa [object Promise] atau JSON
    // if (typeof generated !== 'string') generated = JSON.stringify(generated);
    // generated = generated.replace(/\r?\n+/g, ' ').trim();

    // logEl.textContent += `💬 Hasil AI: ${generated}\n`;
    // logEl.textContent += `💬 Menjalankan komentar manual ke ${commentUrl} dengan @${username}..\n`;

    const commentLink = await twitter.commentByUrl(commentUrl, comment, twitter.USERNAME_TWITTER);
    log.log(
      commentLink
        ? `✅ Komentar berhasil dikirim! Link: ${commentLink}`
        : '❌ Gagal mengirim komentar.',
      commentLink ? '#6f6' : '#f66'
    );
  } catch (err) {
    logEl.textContent += `❌ Gagal menggunakan Puter: ${err.message}\n`;
  }
});

// ----------------- MANUAL JOB RUN -----------------
const jobIdInput = document.getElementById('jobIdInput');
const runJobBtn = document.getElementById('runJob');
if (runJobBtn) {
  runJobBtn.addEventListener('click', async () => {
    const sid = jobIdInput.value.trim();
    if (!sid) return log.log('❌ Masukkan Job ID terlebih dahulu!', '#ff6666');
    log.log(`🚀 Menjalankan manualJob(${sid})...`, '#6cf');
    try {
      await manualJob(sid);
      log.log(`✅ Job ${sid} selesai diproses.`, '#2fff8f');
    } catch (err) {
      log.log(`❌ Gagal menjalankan Job ${sid}: ${err.message}`, '#ff3366');
    }
  });
}

// ==== TOGGLE VPN ====
const toggleVpnBtn = document.getElementById('toggleVpn');

toggleVpnBtn.addEventListener('click', () => {
  vpnEnabled = !vpnEnabled;

  if (vpnEnabled) {
    toggleVpnBtn.textContent = 'VPN ON';
    toggleVpnBtn.classList.add('running');
    openVpn();
    log.log('🔐 VPN diaktifkan secara manual.', '#6f6');
  } else {
    toggleVpnBtn.textContent = 'VPN OFF';
    toggleVpnBtn.classList.remove('running');

    if (openVpn._interval) clearInterval(openVpn._interval);

    log.log('🛑 VPN dimatikan secara manual.', '#f66');
  }
});

// ----------------- WATCHDOG -----------------
// Watchdog anti-freeze: jika isWorking > 2 menit, restart loop
setInterval(() => {
  try {
    if (isWorking && !api.STOP_FLAG) {
      if (!window._lastWorking) window._lastWorking = Date.now();
      if (Date.now() - window._lastWorking > 120000) {
        log.log('⚠️ Job macet >2 menit, reset loop otomatis.', '#ff9');
        // reset flags and restart
        isWorking = false;
        api.STOP_FLAG = true;
        // emulate user click to restart (cleaner than forced restart)
        setTimeout(() => {
          try {
            toggleBtn.click();
          } catch (err) {
            // fallback: directly clear STOP_FLAG and start autoLoop
            api.STOP_FLAG = false;
            autoLoop();
          }
        }, 2000);
      }
    } else {
      window._lastWorking = Date.now();
    }
  } catch (e) {
    // ignore watchdog errors
  }
}, 10000);

// ----------------- End of file -----------------
