// import { getAuthHeaders } from '../utils/headers.js';
// import Log from '../utils/log.js';
// import { safeFetch } from './fetch.js';
// import Jobs from './jobs.js';

// const job = new Jobs();
// const log = new Log();

// export default class API {
//   API_BASE = 'https://wurk.fun/api';
//   STOP_FLAG = true;

//   async getJobs() {
//     const url = `${this.API_BASE}/jobs/cards/open?sort=reward_desc&limit=12&offset=0`;
//     try {
//       const res = await safeFetch(url, { headers: await getAuthHeaders() });
//       const data = await res.json().catch(() => ({}));
//       const jobs = (data.jobs || []).map((j) => j.short_id);
//       log.info(`📦 Ditemukan ${jobs.length} job dari API`);
//       return jobs;
//     } catch (err) {
//       log.error(`❌ Gagal ambil jobs: ${err.message}`);
//       return [];
//     }
//   }

//   async jobInfo(short_id) {
//     const url = `${this.API_BASE}/jobs/cards/profile/${short_id}`;
//     try {
//       const res = await safeFetch(url, { headers: await getAuthHeaders() });
//       const data = await res.json().catch(() => ({}));
//       log.info(`ℹ️ Job info berhasil diambil: ${short_id}`);
//       return data;
//     } catch (err) {
//       log.error(`❌ Gagal ambil job info ${short_id}: ${err.message}`);
//       return null;
//     }
//   }

//   async verifyStep(jobid, captchaId, step) {
//     const type = step.type;
//     const cfg = step.config || {};
//     let payload = {};

//     if (type === 'hold')
//       payload = { heldMs: Math.max(0, (cfg.targetMs || 0) + (cfg.tolerance || 0) - 20) };
//     else if (type === 'target-tap') payload = { hits: cfg.sequence || [] };
//     else if (type === 'slider-snap') payload = { value: (cfg.target || 0) + 2 };
//     else if (type === 'switches') payload = cfg;

//     try {
//       const res = await safeFetch(`${this.API_BASE}/jobs/${jobid}/captcha/verify`, {
//         method: 'POST',
//         headers: await getAuthHeaders(),
//         body: JSON.stringify({ id: captchaId, type, payload }),
//       });

//       const data = await res.json().catch(() => ({}));
//       const ok = res.ok && data.ok !== false;
//       const done = data.done === true;

//       log.info(`🧩 Step ${type} → ${ok ? '✅ OK' : '❌ FAIL'} | done=${done}`);

//       return { ok, done, data };
//     } catch (err) {
//       log.error(`❌ Gagal verify step ${type}: ${err.message}`);
//       return { ok: false, done: false, data: {} };
//     }
//   }

//   async getRepostUrl(jobid) {
//     log.info(`🔍 Mengambil repost URL untuk job ${jobid}...`, '#9cf');
//     const res = await safeFetch(`${this.API_BASE}/jobs/${jobid}/repost-url`, {
//       headers: await getAuthHeaders(),
//     });
//     const data = await res.json().catch(() => ({}));
//     const url = data.url || null;
//     if (url) log.log(`🔗 Repost URL: ${url}`, '#6f6');
//     else log.log(`❌ Tidak berhasil mendapatkan repost URL`, '#f66');
//     return url;
//   }

//   async withdraw() {
//     const url = `${this.API_BASE}/withdraw`;
//     try {
//       const headers = await getAuthHeaders();
//       const res = await safeFetch(url, {
//         method: 'POST',
//         headers: { ...headers, 'content-type': 'application/json' },
//       });

//       const data = await res.json().catch(() => ({}));

//       if (res.ok) {
//         log.log('💸 Withdraw sukses!', '#6f6');
//         console.log('[withdraw] ✅ Response:', data);
//         return { ok: true, data };
//       } else {
//         log.log(`❌ Withdraw gagal (${res.status}): ${data.message || 'Unknown error'}`, '#f66');
//         console.error('[withdraw] ❌ Error:', data);
//         return { ok: false, data };
//       }
//     } catch (err) {
//       log.log(`❌ Error saat withdraw: ${err.message}`, '#f66');
//       console.error('[withdraw] 💥 Exception:', err);
//       return { ok: false, error: err.message };
//     }
//   }

//   async runCaptcha(job) {
//     try {
//       log.log(`🤖 Mulai captcha untuk job ${job.short_id}`, '#6ff');

//       const startRes = await safeFetch(`${this.API_BASE}/jobs/${job.short_id}/captcha/start`, {
//         method: 'POST',
//         headers: await getAuthHeaders(),
//       });

//       const startData = await startRes.json().catch(() => ({}));
//       const captchaId = startData.id;
//       const steps = startData.steps || [];

//       if (!captchaId) {
//         log.log(`❌ Gagal memulai captcha: tidak ada captchaId`, '#f66');
//         return false;
//       }

//       log.log(captchaId);

//       for (const step of steps) {
//         // if (this.STOP_FLAG) {
//         //   log.log('⏹️ Dihentikan oleh STOP_FLAG', '#ff9');
//         //   return false;
//         // }

//         const { ok, done } = await this.verifyStep(job.short_id, captchaId, step);
//         if (!ok) {
//           log.log(`❌ Step captcha gagal (${step.type})`, '#f66');
//           return false;
//         }

//         if (done) {
//           log.log(`✅ Captcha selesai untuk job ${job.short_id}`, '#6f6');
//           break;
//         }

//         await new Promise((r) => setTimeout(r, 800));
//       }

//       if (typeof job.saveDoneJob === 'function') {
//         await job.saveDoneJob(job.short_id);
//       } else if (typeof saveDoneJob === 'function') {
//         await saveDoneJob(job.short_id);
//       }

//       log.log(`✅ Job ${job.short_id} selesai diproses.`, '#6f6');
//       return true;
//     } catch (err) {
//       log.log(`💥 Error saat runCaptcha: ${err.message}`, '#f66');
//       return false;
//     }
//   }

//   async ackJob(jobid) {
//     const url = `${this.API_BASE}/jobs/${jobid}/ack`;
//     try {
//       const res = await safeFetch(url, {
//         method: 'POST',
//         headers: await getAuthHeaders(),
//         body: null,
//       });
//       if (res.ok) {
//         log.log(`✅ Job ${jobid} berhasil di-ack.`, '#6f6');
//         return true;
//       } else {
//         log.log(`⚠️ Gagal ack job ${jobid}: ${res.status}`, '#ff9');
//         return false;
//       }
//     } catch (err) {
//       log.log(`❌ Error ack job ${jobid}: ${err.message}`, '#f66');
//       return false;
//     }
//   }

//   async getPostUrl(jobid) {
//     log.log(`🔍 Mengambil post URL untuk job ${jobid}...`, '#9cf');
//     try {
//       const res = await safeFetch(`${this.API_BASE}/jobs/${jobid}/post-url`, {
//         headers: await getAuthHeaders(),
//       });

//       const data = await res.json().catch(() => ({}));
//       const url = data?.url || null;

//       if (url) {
//         log.log(`🔗 Post URL ditemukan: ${url}`, '#6f6');
//         return url;
//       } else {
//         log.log(`⚠️ Tidak ada URL post ditemukan untuk job ${jobid}`, '#ff9');
//         return null;
//       }
//     } catch (err) {
//       log.log(`❌ Gagal ambil post URL untuk job ${jobid}: ${err.message}`, '#f66');
//       return null;
//     }
//   }

//   async verifyComment(jobId, commentUrl) {
//     const url = `${this.API_BASE}/jobs/${jobId}/verify-comment`;

//     try {
//       const headers = await getAuthHeaders();
//       const body = JSON.stringify({ input: commentUrl });

//       console.log('[verifyComment] 🛰️ Request Debug:', {
//         endpoint: url,
//         method: 'POST',
//         headers,
//         body: JSON.parse(body),
//       });

//       const res = await fetch(url, {
//         method: 'POST',
//         headers,
//         body,
//       });

//       const rawText = await res.text();
//       console.log('[verifyComment] 📦 Raw Response:', {
//         status: res.status,
//         ok: res.ok,
//         body: rawText,
//       });

//       let data = {};
//       try {
//         data = JSON.parse(rawText);
//       } catch {
//         console.warn('[verifyComment] ⚠️ Response bukan JSON valid:', rawText);
//       }

//       if (data?.message?.toLowerCase?.().includes('pid or url required')) {
//         console.warn('⚠️ Server bilang: pid or url required — kemungkinan input kosong');
//         console.warn('🧩 commentUrl dikirim:', commentUrl);
//       }

//       if (res.status === 409) {
//         console.log('[verifyComment] ⚠️ Conflict 409:', data.message);
//         await job.saveDoneJob(jobId);
//         return { verified: false, message: data.message };
//       }

//       if (!res.ok) {
//         console.error('[verifyComment] ❌ HTTP Error:', res.status, data);
//         return { verified: false, message: data.message || 'HTTP error' };
//       }

//       const verified = !!data.verified;
//       const message = data.message || (verified ? 'comment verified' : 'verification failed');

//       console.log(`[verifyComment] ✅ Result: verified=${verified}, message="${message}"`);
//       log.log(
//         `💬 Verifikasi komentar: ${verified ? '✅ Berhasil' : '❌ Gagal'} (${message})`,
//         verified ? '#6f6' : '#f66'
//       );

//       return { verified, message };
//     } catch (err) {
//       console.error('[verifyComment] 💥 Exception:', err);
//       log.log(`❌ Gagal verify comment: ${err.message}`, '#f66');
//       return { verified: false, message: err.message };
//     }
//   }

//   async retweetsSync(jobId) {
//     const url = `${this.API_BASE}/jobs/${jobId}/retweets/sync`;

//     try {
//       const headers = await getAuthHeaders();

//       const res = await safeFetch(url, {
//         method: 'POST',
//         headers: { ...headers, 'content-type': 'application/json' },
//       });

//       const data = await res.json().catch(() => ({}));
//       const { ok = false, pid = null, inserted = 0, fetched = 0 } = data;

//       if (ok) {
//         log.log(
//           `🔁 Retweet Sync Berhasil: pid=${pid}, inserted=${inserted}, fetched=${fetched}`,
//           '#6f6'
//         );
//       } else {
//         log.log(`⚠️ Retweet Sync gagal: ${JSON.stringify(data)}`, '#f66');
//       }

//       return { ok, pid, inserted, fetched };
//     } catch (err) {
//       log.log(`❌ Gagal retweets sync: ${err.message}`, '#f66');
//       return { ok: false, pid: null, inserted: 0, fetched: 0 };
//     }
//   }
// }

import { getAuthHeaders } from '../utils/headers.js';
import Log from '../utils/log.js';
import { safeFetch } from './fetch.js';
import Jobs from './jobs.js';

const job = new Jobs();
const log = new Log();

export default class API {
  API_BASE = 'https://wurk.fun/api';
  STOP_FLAG = true;

  // GET JOB LIST
  async getJobs() {
    const url = `${this.API_BASE}/jobs/cards/open?sort=reward_desc&limit=12&offset=0`;
    try {
      const res = await safeFetch(url, { headers: await getAuthHeaders() });
      const data = await res.json().catch(() => ({}));
      const jobs = (data.jobs || []).map((j) => j.short_id);

      log.info(`📦 Ditemukan ${jobs.length} job tersedia`);
      return jobs;
    } catch (err) {
      log.error(`Gagal ambil jobs: ${err.message}`);
      return [];
    }
  }

  // JOB INFO
  async jobInfo(short_id) {
    try {
      const res = await safeFetch(`${this.API_BASE}/jobs/cards/profile/${short_id}`, {
        headers: await getAuthHeaders(),
      });

      const data = await res.json().catch(() => ({}));
      log.info(`Job info berhasil: ${short_id}`);
      return data;
    } catch (err) {
      log.error(`Gagal ambil job info ${short_id}: ${err.message}`);
      return null;
    }
  }

  // CAPTCHA STEP VERIFY
  async verifyStep(jobid, captchaId, step) {
    const type = step.type;
    const cfg = step.config || {};
    let payload = {};

    if (type === 'hold') {
      payload = {
        heldMs: Math.max(0, (cfg.targetMs || 0) + (cfg.tolerance || 0) - 20),
      };
    } else if (type === 'target-tap') {
      payload = { hits: cfg.sequence || [] };
    } else if (type === 'slider-snap') {
      payload = { value: (cfg.target || 0) + 2 };
    } else if (type === 'switches') payload = cfg;

    try {
      const res = await safeFetch(`${this.API_BASE}/jobs/${jobid}/captcha/verify`, {
        method: 'POST',
        headers: await getAuthHeaders(),
        body: JSON.stringify({ id: captchaId, type, payload }),
      });

      const data = await res.json().catch(() => ({}));
      const ok = res.ok && data.ok !== false;
      const done = data.done === true;

      log.action(`Step ${type} → ${ok ? 'OK' : 'FAIL'} | done=${done}`);
      return { ok, done, data };
    } catch (err) {
      log.error(`Gagal verify step ${type}: ${err.message}`);
      return { ok: false, done: false, data: {} };
    }
  }

  // AMBIL URL RETWEET
  async getRepostUrl(jobid) {
    log.action(`Ambil repost URL untuk job ${jobid}...`);

    try {
      const res = await safeFetch(`${this.API_BASE}/jobs/${jobid}/repost-url`, {
        headers: await getAuthHeaders(),
      });

      const data = await res.json().catch(() => ({}));
      const url = data.url || null;

      if (url) log.success(`Repost URL: ${url}`);
      else log.warning(`Tidak ada repost URL`);

      return url;
    } catch (err) {
      log.error(`Gagal ambil repost URL: ${err.message}`);
      return null;
    }
  }

  // WITHDRAW
  async withdraw() {
    try {
      const headers = await getAuthHeaders();
      const res = await safeFetch(`${this.API_BASE}/withdraw`, {
        method: 'POST',
        headers: { ...headers, 'content-type': 'application/json' },
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        log.success('Withdraw sukses!');
        return { ok: true, data };
      } else {
        log.warning(`Withdraw gagal: ${data.message || res.status}`);
        return { ok: false, data };
      }
    } catch (err) {
      log.error(`Error withdraw: ${err.message}`);
      return { ok: false, error: err.message };
    }
  }

  // RUN CAPTCHA
  async runCaptcha(jobData) {
    try {
      log.action(`Mulai captcha untuk job ${jobData.short_id}`);

      const startRes = await safeFetch(`${this.API_BASE}/jobs/${jobData.short_id}/captcha/start`, {
        method: 'POST',
        headers: await getAuthHeaders(),
      });

      const startData = await startRes.json().catch(() => ({}));
      const captchaId = startData.id;
      const steps = startData.steps || [];

      if (!captchaId) {
        log.error('Gagal memulai captcha (no captchaId)');
        return false;
      }

      for (const step of steps) {
        const { ok, done } = await this.verifyStep(jobData.short_id, captchaId, step);

        if (!ok) {
          log.error(`Step captcha gagal: ${step.type}`);
          return false;
        }

        if (done) {
          log.success(`Captcha selesai untuk job ${jobData.short_id}`);
          break;
        }

        await new Promise((r) => setTimeout(r, 800));
      }

      log.success(`Captcha success job ${jobData.short_id}`);
      return true;
    } catch (err) {
      log.error(`Error runCaptcha: ${err.message}`);
      return false;
    }
  }

  // ACK JOB
  async ackJob(jobid) {
    try {
      const res = await safeFetch(`${this.API_BASE}/jobs/${jobid}/ack`, {
        method: 'POST',
        headers: await getAuthHeaders(),
      });

      if (res.ok) {
        log.success(`Job ${jobid} ACK sukses`);
        return true;
      } else {
        log.warning(`Gagal ACK job ${jobid}: ${res.status}`);
        return false;
      }
    } catch (err) {
      log.error(`Error ACK job ${jobid}: ${err.message}`);
      return false;
    }
  }

  // GET POST URL (COMMENT TASK)
  async getPostUrl(jobid) {
    log.action(`Ambil post URL job ${jobid}...`);

    try {
      const res = await safeFetch(`${this.API_BASE}/jobs/${jobid}/post-url`, {
        headers: await getAuthHeaders(),
      });

      const data = await res.json().catch(() => ({}));
      const url = data.url || null;

      if (url) log.success(`Post URL: ${url}`);
      else log.warning(`Tidak menemukan URL post`);

      return url;
    } catch (err) {
      log.error(`Gagal ambil post URL: ${err.message}`);
      return null;
    }
  }

  // VERIFY COMMENT
  async verifyComment(jobId, commentUrl) {
    try {
      const headers = await getAuthHeaders();
      const body = JSON.stringify({ input: commentUrl });

      const res = await fetch(`${this.API_BASE}/jobs/${jobId}/verify-comment`, {
        method: 'POST',
        headers,
        body,
      });

      const raw = await res.text();
      let data = {};

      try {
        data = JSON.parse(raw);
      } catch {
        log.warning(`Response verify-comment bukan JSON valid`);
      }

      if (res.status === 409) {
        log.warning(`409 Conflict pada verify-comment`);
        await job.saveDoneJob(jobId);
        return { verified: false };
      }

      if (!res.ok) {
        log.error(`HTTP error verify-comment: ${res.status}`);
        return { verified: false };
      }

      const verified = !!data.verified;

      if (verified) log.success(`Komentar terverifikasi!`);
      else log.error(`Komentar tidak valid!`);

      return { verified };
    } catch (err) {
      log.error(`Error verify comment: ${err.message}`);
      return { verified: false };
    }
  }

  // RETWEET SYNC
  async retweetsSync(jobId) {
    try {
      const headers = await getAuthHeaders();

      const res = await safeFetch(`${this.API_BASE}/jobs/${jobId}/retweets/sync`, {
        method: 'POST',
        headers,
      });

      const data = await res.json().catch(() => ({}));
      const { ok = false } = data;

      if (ok) log.success(`Retweet Sync OK`);
      else log.warning(`Retweet Sync gagal`);

      return data;
    } catch (err) {
      log.error(`Error retweetsSync: ${err.message}`);
      return { ok: false };
    }
  }

  // GET ACCOUNT INFO
  async getAccountInfo() {
    try {
      const res = await safeFetch(`${this.API_BASE}/account/me`, {
        headers: await getAuthHeaders(),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        log.error(`Gagal ambil account info: ${res.status}`);
        return null;
      }

      const balance = data?.account?.balance || '0';

      log.success(`Balance akun: ${balance}`);

      return data.account;
    } catch (err) {
      log.error(`Error getAccountInfo: ${err.message}`);
      return null;
    }
  }
}
