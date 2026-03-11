// import Log from '../utils/log.js';
// const log = new Log();
// export default class Jobs {
//   CACHE_KEY = 'done_jobs';

//   async getDoneJobs() {
//     return new Promise((resolve) =>
//       chrome.storage.local.get([this.CACHE_KEY], (r) => resolve(r[this.CACHE_KEY] || []))
//     );
//   }

//   async saveDoneJob(jobid) {
//     const data = await this.getDoneJobs();
//     if (!data.includes(jobid)) {
//       data.push(jobid);
//       await chrome.storage.local.set({ [this.CACHE_KEY]: data });
//       log.log(`💾 Job ${jobid} disimpan ke cache`, '#aaa');
//     }
//   }
// }

import Log from '../utils/log.js';
const log = new Log();

export default class Jobs {
  CACHE_KEY = 'done_jobs';

  async getDoneJobs() {
    return new Promise((resolve) =>
      chrome.storage.local.get([this.CACHE_KEY], (r) => resolve(r[this.CACHE_KEY] || []))
    );
  }

  async saveDoneJob(jobid) {
    try {
      const data = await this.getDoneJobs();

      if (!data.includes(jobid)) {
        data.push(jobid);
        await chrome.storage.local.set({ [this.CACHE_KEY]: data });

        log.success(`Job ${jobid} ditandai selesai`);
      } else {
        log.info(`Job ${jobid} sudah ada di cache`);
      }
    } catch (err) {
      log.error(`Gagal menyimpan job ${jobid}: ${err.message}`);
    }
  }
}
