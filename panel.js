// panel.js FINAL (Optimized + Clean Log Color + Stable Loop)

import Api from './api/api.js';
import { generateCommentv2 } from './api/comment.js';
import Jobs from './api/jobs.js';
import Twitter from './api/twitter.js';
import { delay } from './utils/delay.js';
import Log from './utils/log.js';

const twitter = new Twitter();
const api = new Api();
const job = new Jobs();
const log = new Log();

let isWorking = false;
let vpnEnabled = false;
let _toggleBusy = false;
let _autoLoopPromise = null;

// ====================================================================================
// STORAGE HELPERS
// ====================================================================================
const storageGet = async (keys) => {
  if (chrome?.storage?.local?.get.length === 1) return await chrome.storage.local.get(keys);
  return new Promise((res) => chrome.storage.local.get(keys, res));
};

const storageSet = async (obj) => {
  if (chrome?.storage?.local?.set.length === 1) return await chrome.storage.local.set(obj);
  return new Promise((res) => chrome.storage.local.set(obj, res));
};

await loadStoredKeys();

// ====================================================================================
// AUTO LOOP UTAMA
// ====================================================================================

async function autoLoop() {
  if (_autoLoopPromise) return _autoLoopPromise;

  _autoLoopPromise = (async () => {
    api.STOP_FLAG = false;
    log.info('🚀 Auto-loop dimulai.');

    while (!api.STOP_FLAG) {
      try {
        if (isWorking) {
          await delay(1000);
          continue;
        }

        log.info('🔎 Mencari job baru...');

        let jobIds = [];
        try {
          jobIds = (await api.getJobs()) || [];
        } catch (err) {
          log.error(`Gagal mendapatkan job: ${err.message}`);
          await delay(5000);
          continue;
        }

        const done = (await job.getDoneJobs()) || [];
        const newJobs = jobIds.filter((id) => !done.includes(id));

        if (!newJobs.length) {
          log.warning('Tidak ada job baru. Menunggu 8 detik...');
          await delay(8000);
          continue;
        }

        log.success(`🎯 ${newJobs.length} job baru ditemukan.`);

        // ========== PROSES JOB SATU PER SATU ==========
        for (const sid of newJobs) {
          if (api.STOP_FLAG) break;

          isWorking = true;
          window._lastWorking = Date.now();

          log.action(`▶️ Memproses job ${sid}`);

          try {
            const detail = await api.jobInfo(sid);
            const mainJob = detail?.job;

            if (!mainJob) {
              log.warning(`Lewati job ${sid} (data kosong)`);
              continue;
            }

            const type = (mainJob.job_type || '').toLowerCase();
            const reward = parseFloat(mainJob.reward_per_retweet_sol || 0);
            const cooldown = parseFloat(mainJob.cooldown_minutes || 0);
            const min_rank = parseFloat(mainJob.min_rank || 0);
            const status = mainJob.work_status || 'unknown';

            // FILTER
            // FILTER
            if (
              (cooldown > 1400 && reward < 0.0002) ||
              min_rank > 1 ||
              ['completed', 'done'].includes(status)
            ) {
              log.warning(
                `⏭️ Skip job ${sid} (rank=${min_rank}, cd=${cooldown}, reward=${reward})`
              );

              // 🔥 FIX: Simpan sebagai done supaya TIDAK dipanggil lagi
              await job.saveDoneJob(sid);
              log.info(`✔️ Job ${sid} disimpan ke cache karena tidak lolos filter.`);

              continue;
            }

            // HANDLERS
            if (type === 'repost') {
              await handleRepostJob(sid, mainJob);
            } else {
              await handleCommentJob(
                sid,
                type,
                mainJob.tweet_snapshot?.text || '',
                mainJob.message_markdown
              );
            }

            // SIMPAN DONE
            await job.saveDoneJob(sid);
            log.success(`Job ${sid} selesai.`);
          } catch (err) {
            log.error(`Error job ${sid}: ${err.message}`);
          } finally {
            isWorking = false;
            window._lastWorking = Date.now();
            await delay(1200);
          }
        }

        await delay(8000);
      } catch (err) {
        log.error(`Error loop utama: ${err.message}`);
        await delay(5000);
      }
    }

    log.action('🛑 Auto-loop dihentikan.');
    _autoLoopPromise = null;
  })();

  return _autoLoopPromise;
}

// ====================================================================================
// MANUAL JOB
// ====================================================================================
async function manualJob(sid) {
  if (isWorking) return log.warning('Sedang menjalankan job lain, tunggu selesai.');

  isWorking = true;
  window._lastWorking = Date.now();

  log.action(`🚀 ManualJob(${sid}) berjalan...`);

  try {
    const detail = await api.jobInfo(sid);
    const mainJob = detail?.job;

    if (!mainJob) return log.warning(`Job ${sid} data kosong.`);

    const type = (mainJob.job_type || '').toLowerCase();
    if (!['repost', 'comment', 'repost_comment'].includes(type)) {
      return log.warning(`Lewati job ${sid} (tipe tidak sesuai)`);
    }

    if (type === 'repost') await handleRepostJob(sid, mainJob);
    else await handleCommentJob(sid, type, mainJob.tweet_snapshot?.text, mainJob.message_markdown);

    await job.saveDoneJob(sid);
    log.success(`Manual job ${sid} selesai.`);
  } catch (err) {
    log.error(`Error manualJob ${sid}: ${err.message}`);
  } finally {
    isWorking = false;
  }
}

// ====================================================================================
// JOB HANDLER — REPOST
// ====================================================================================
async function handleRepostJob(sid, data) {
  try {
    log.info(`Captcha job ${sid}...`);

    const ok = await api.runCaptcha(data);
    const url = ok ? await api.getRepostUrl(sid) : '';

    if (!url) {
      log.warning(`Tidak menemukan URL tweet job ${sid}`);
      return;
    }

    log.action(`🔁 Retweet ${url}`);
    const success = await twitter.retweetByUrl(url);

    if (success) await openAndCloseJobTab(sid);
  } catch (err) {
    log.error(`handleRepostJob error: ${err.message}`);
  }
}

// ====================================================================================
// JOB HANDLER — COMMENT
// ====================================================================================
async function handleCommentJob(sid, type, text, message) {
  try {
    const ack = await api.ackJob(sid);
    if (!ack) return log.warning(`Ack gagal untuk job ${sid}`);

    const post = await api.getPostUrl(sid);
    if (!post) return log.warning(`Tidak ada URL post untuk job ${sid}`);

    const { USERNAME_TWITTER } = await storageGet('USERNAME_TWITTER');
    const username = USERNAME_TWITTER || 'unknown_user';

    const tags = await twitter.extractTagsFromText(text);
    const generated = await generateCommentv2(message, text);

    const final = `${generated} ${tags || ''}`.trim();

    log.action(`💬 Comment ${post}`);

    const link = await twitter.commentByUrl(post, final, username);
    if (!link) return log.warning(`Komentar gagal job ${sid}`);

    const verify = await api.verifyComment(sid, link);

    if (verify?.verified) {
      if (type === 'repost_comment') await api.retweetsSync(sid);
      await openAndCloseJobTab(sid);
      log.success(`Komentar OK job ${sid}`);
    } else {
      log.error(`Verifikasi gagal job ${sid}`);
    }
  } catch (err) {
    log.error(`handleCommentJob error: ${err.message}`);
  }
}

// ====================================================================================
// TAB CONTROL
// ====================================================================================
async function openAndCloseJobTab(sid) {
  try {
    const tab = await chrome.tabs.create({ url: `https://wurk.fun/job/${sid}` });
    await delay(15000);
    await chrome.tabs.remove(tab.id);
  } catch (err) {
    log.warning(`Gagal tutup tab job ${sid}: ${err.message}`);
  }
}

// ====================================================================================
// VPN AUTO
// ====================================================================================
// function openVpn() {
//   if (openVpn._interval) clearInterval(openVpn._interval);

//   const RUN = async () => {
//     if (!vpnEnabled || api.STOP_FLAG || isWorking) return;

//     try {
//       const tab = await chrome.tabs.create({
//         url: 'chrome-extension://eppiocemhmnlbhjplcgkofciiegomcon/popup/index.html',
//         active: false,
//       });

//       await delay(15000);
//       await chrome.tabs.remove(tab.id);
//     } catch (err) {
//       log.warning(`VPN error: ${err.message}`);
//     }
//   };

//   openVpn._interval = setInterval(RUN, 75000);
//   RUN();
// }

const toggleVpn = document.getElementById('toggleVpn');

toggleVpn.addEventListener('click', async () => {
  vpnEnabled = !vpnEnabled;

  toggleVpn.textContent = vpnEnabled ? 'VPN ON' : 'VPN OFF';
  toggleVpn.classList.toggle('running', vpnEnabled);

  if (vpnEnabled) {
    log.success('VPN aktif.');
    await openVpn(true); // paksa buka sekali saat toggle
  } else {
    if (openVpn._interval) clearInterval(openVpn._interval);
    log.warning('VPN dimatikan.');
  }
});

// openVpn now supports immediate open
async function openVpn(force = false) {
  if (openVpn._interval) clearInterval(openVpn._interval);

  const RUN = async () => {
    if (!vpnEnabled || (!force && (api.STOP_FLAG || isWorking))) return;

    try {
      const tab = await chrome.tabs.create({
        url: 'chrome-extension://eppiocemhmnlbhjplcgkofciiegomcon/popup/index.html',
        active: false,
      });

      await delay(15000);
      await chrome.tabs.remove(tab.id);
    } catch (err) {
      log.warning(`VPN error: ${err.message}`);
    }
  };

  openVpn._interval = setInterval(RUN, 75000);
  RUN(); // jalankan sekali langsung
}

// ====================================================================================
// AUTO CHECK BALANCE (Setiap 1 jam)
// ====================================================================================

function autoCheckBalance() {
  if (autoCheckBalance._interval) clearInterval(autoCheckBalance._interval);

  const RUN = async () => {
    if (api.STOP_FLAG || isWorking) return;

    try {
      log.info('💰 Mengecek saldo akun...');

      const acc = await api.getAccountInfo();
      if (!acc) {
        log.warning('Gagal ambil balance.');
        return;
      }

      const balance = parseFloat(acc.balance || '0');
      log.success(`Saldo saat ini: ${balance}`);

      if (balance >= 0.002) {
        log.action(`🔔 Balance ≥ 0.002 (${balance}). Mengirim withdraw...`);

        const res = await api.withdraw();

        if (res?.success || res?.status === 'ok') {
          log.success('💸 Withdraw otomatis berhasil!');
        } else {
          log.warning(`Withdraw gagal: ${res?.message || 'tanpa pesan'}`);
        }
      }
    } catch (err) {
      log.error(`autoCheckBalance error: ${err.message}`);
    }
  };

  // jalan setiap 1 jam (3600000 ms)
  autoCheckBalance._interval = setInterval(RUN, 3600000);

  RUN(); // jalankan langsung sekali saat extension di-load
}

// ====================================================================================
// WURK AUTO OPEN
// ====================================================================================
function openWurk() {
  if (openWurk._interval) clearInterval(openWurk._interval);

  const RUN = async () => {
    if (api.STOP_FLAG || isWorking) return;

    const EXT = 'https://wurk.fun/profile';

    try {
      const tabs = await chrome.tabs.query({});
      let found = tabs.find((t) => t.url?.startsWith(EXT));

      if (!found) {
        log.info('Membuka tab wurk...');
        found = await chrome.tabs.create({ url: EXT, active: false });
        await delay(3000);
      } else {
        log.info('Refreshing tab wurk...');
        chrome.tabs.reload(found.id);
      }
    } catch (err) {
      log.error(`Auto-open/refresh wurk error: ${err.message}`);
    }
  };

  // jalan setiap 10 menit
  openWurk._interval = setInterval(RUN, 600000);

  RUN();
}

// ====================================================================================
// LOAD USERNAME
// ====================================================================================
async function loadStoredKeys() {
  try {
    const { USERNAME_TWITTER } = await storageGet('USERNAME_TWITTER');
    if (USERNAME_TWITTER) {
      twitter.USERNAME_TWITTER = USERNAME_TWITTER;
      document.getElementById('twitterUser').value = USERNAME_TWITTER;
      log.success(`Username Twitter dimuat: ${USERNAME_TWITTER}`);
    }
  } catch (err) {
    log.error(`loadStoredKeys error: ${err.message}`);
  }
}

// ====================================================================================
// BUTTON EVENTS
// ====================================================================================

// SAVE USERNAME
document.getElementById('username').addEventListener('click', async () => {
  const value = document.getElementById('twitterUser').value.trim();
  if (!value) return alert('Masukkan username!');

  twitter.USERNAME_TWITTER = value;
  await storageSet({ USERNAME_TWITTER: value });

  log.success('Username disimpan.');
});

// RETWEET MANUAL
document.getElementById('manualRt').addEventListener('click', async () => {
  const url = document.getElementById('manualUrl').value.trim();
  if (!url) return alert('Masukkan URL!');

  try {
    await twitter.retweetByUrl(url);
    log.success('Retweet berhasil.');
  } catch (err) {
    log.error(`manualRt error: ${err.message}`);
  }
});

// START / STOP
document.getElementById('toggleRun').addEventListener('click', async () => {
  if (_toggleBusy) return;
  _toggleBusy = true;

  try {
    if (api.STOP_FLAG) {
      api.STOP_FLAG = false;
      toggleRun.textContent = 'Stop';
      toggleRun.classList.add('running');

      autoLoop();
      openWurk();
      autoCheckBalance();
      if (vpnEnabled) openVpn();
    } else {
      api.STOP_FLAG = true;
      toggleRun.textContent = 'Mulai';
      toggleRun.classList.remove('running');

      if (openVpn._interval) clearInterval(openVpn._interval);
      if (openWurk._interval) clearInterval(openWurk._interval);

      log.warning('Dihentikan oleh pengguna.');
    }
  } finally {
    setTimeout(() => (_toggleBusy = false), 500);
  }
});

// IMPORT JSON DONE JOBS
const fileInput = document.getElementById('fileInput');
document.getElementById('import').addEventListener('click', () => fileInput.click());

fileInput.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  try {
    const text = await file.text();
    const ids = JSON.parse(text);

    const store = await storageGet('done_jobs');
    const merged = Array.from(new Set([...(store.done_jobs || []), ...ids]));

    await storageSet({ done_jobs: merged });
    log.success(`Import OK. Total: ${merged.length}`);
  } catch (err) {
    log.error(`Import gagal: ${err.message}`);
  }

  e.target.value = '';
});

// MANUAL COMMENT
document.getElementById('manualComment').addEventListener('click', async () => {
  const url = document.getElementById('commentUrl').value.trim();
  const text = document.getElementById('commentText').value.trim();

  if (!text) return log.error('Masukkan teks komentar!');

  try {
    const generated = await generateCommentv2(text, 'nothing');
    const link = await twitter.commentByUrl(url, generated, twitter.USERNAME_TWITTER);

    if (link) log.success('Komentar berhasil.');
    else log.error('Komentar gagal.');
  } catch (err) {
    log.error(`manualComment error: ${err.message}`);
  }
});

// MANUAL JOB
document.getElementById('runJob').addEventListener('click', async () => {
  const sid = document.getElementById('jobIdInput').value.trim();
  if (!sid) return log.error('Masukkan Job ID!');

  await manualJob(sid);
});

// WITHDRAW BUTTON
document.getElementById('withdrawBtn').addEventListener('click', async () => {
  try {
    log.action('💸 Mengirim permintaan withdraw...');

    const res = await api.withdraw();

    if (!res) {
      return log.error('Withdraw gagal — Tidak ada respon dari server.');
    }

    if (res?.success || res?.status === 'ok') {
      log.success('💰 Withdraw berhasil diproses!');
    } else {
      log.warning(`Withdraw gagal: ${res?.message || 'Tidak diketahui'}`);
    }
  } catch (err) {
    log.error(`Withdraw error: ${err.message}`);
  }
});

// VPN TOGGLE
// document.addEventListener('DOMContentLoaded', () => {
//   const toggleVpn = document.getElementById('toggleVpn');

//   toggleVpn.addEventListener('click', () => {
//     vpnEnabled = !vpnEnabled; // pakai global, jangan redeclare

//     toggleVpn.textContent = vpnEnabled ? 'VPN ON' : 'VPN OFF';
//     toggleVpn.classList.toggle('running', vpnEnabled);

//     if (vpnEnabled) {
//       openVpn();
//       log.success('VPN aktif.');
//     } else {
//       if (openVpn._interval) clearInterval(openVpn._interval);
//       log.warning('VPN dimatikan.');
//     }
//   });
// });

document.getElementById('toggleVpn').addEventListener('click', async () => {
  if (vpnEnabled) {
    openVpn();
    log.success('VPN aktif.');
    toggleVpn.textContent = 'VPN ON';
    toggleVpn.classList.add('running');
  } else {
    toggleVpn.textContent = 'VPN OFF';
    if (openVpn._interval) clearInterval(openVpn._interval);
    toggleVpn.classList.remove('running');
    log.warning('VPN dimatikan.');
  }
});

document.getElementById('toggleRun').addEventListener('click', async () => {
  if (_toggleBusy) return;
  _toggleBusy = true;

  try {
    if (api.STOP_FLAG) {
      api.STOP_FLAG = false;
      toggleRun.textContent = 'Stop';
      toggleRun.classList.add('running');

      autoLoop();
      openWurk();
      if (vpnEnabled) openVpn();
    } else {
      api.STOP_FLAG = true;
      toggleRun.textContent = 'Mulai';
      toggleRun.classList.remove('running');

      if (openVpn._interval) clearInterval(openVpn._interval);
      if (openWurk._interval) clearInterval(openWurk._interval);

      log.warning('Dihentikan oleh pengguna.');
    }
  } finally {
    setTimeout(() => (_toggleBusy = false), 500);
  }
});

// ====================================================================================
// WATCHDOG
// ====================================================================================
setInterval(() => {
  try {
    if (!api.STOP_FLAG && isWorking) {
      if (!window._lastWorking) window._lastWorking = Date.now();

      if (Date.now() - window._lastWorking > 120000) {
        log.warning('Job macet >2 menit. Restart loop…');

        isWorking = false;
        api.STOP_FLAG = true;

        setTimeout(() => {
          try {
            document.getElementById('toggleRun').click();
          } catch (_) {
            api.STOP_FLAG = false;
            autoLoop();
          }
        }, 1500);
      }
    } else {
      window._lastWorking = Date.now();
    }
  } catch (_) {}
}, 10000);
