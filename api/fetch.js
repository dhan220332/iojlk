// import { delay } from '../utils/delay.js';
// import Log from '../utils/log.js';
// const log = new Log();
// export async function safeFetch(
//   url,
//   options = {},
//   retryDelay = 3000,
//   timeout = 15000,
//   maxRetries = 5
// ) {
//   for (let attempt = 1; attempt <= maxRetries; attempt++) {
//     const ctrl = new AbortController();
//     const timer = setTimeout(() => ctrl.abort(), timeout);

//     try {
//       const res = await fetch(url, { ...options, signal: ctrl.signal });
//       clearTimeout(timer);

//       // ⚠️ Stop retry kalau error-nya permanen (409, 400, 403)
//       if ([400, 403, 409].includes(res.status)) return res;

//       if (!res.ok) {
//         log.log(`⚠️ Fetch gagal (HTTP ${res.status}) percobaan ${attempt}/${maxRetries}`, '#f99');
//         if (attempt < maxRetries) {
//           await delay(retryDelay);
//           continue;
//         }
//         log.log(`❌ Gagal setelah ${maxRetries} percobaan: ${url}`, '#f66');
//         return res;
//       }

//       // ✅ Sukses
//       if (attempt > 1) log.log(`✅ Fetch berhasil di percobaan ${attempt}`, '#9f9');
//       return res;
//     } catch (err) {
//       clearTimeout(timer);
//       const msg = err.name === 'AbortError' ? 'Timeout' : err.message;
//       log.log(`⚠️ Fetch error (${msg}) percobaan ${attempt}/${maxRetries}`, '#f99');

//       if (attempt < maxRetries) {
//         await delay(retryDelay);
//       } else {
//         log.log(`❌ Fetch gagal permanen setelah ${maxRetries} percobaan: ${url}`, '#f66');
//         throw err;
//       }
//     }
//   }
// }
import { delay } from '../utils/delay.js';
import Log from '../utils/log.js';

const log = new Log();

export async function safeFetch(
  url,
  options = {},
  retryDelay = 2500,
  timeout = 15000,
  maxRetries = 5
) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);

    try {
      const res = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(timer);

      // 🚫 Error permanen → jangan retry
      if ([400, 403, 409].includes(res.status)) {
        log.warning(`HTTP ${res.status} (permanent error) → no retry`);
        return res;
      }

      // ❌ HTTP error → retry
      if (!res.ok) {
        log.warning(`Fetch gagal (HTTP ${res.status}) attempt ${attempt}/${maxRetries}`);

        if (attempt < maxRetries) {
          await delay(retryDelay);
          continue;
        }

        log.error(`Fetch gagal permanen setelah ${maxRetries} percobaan`);
        return res;
      }

      // ✅ Sukses (kalau di atas attempt 1 → success log)
      if (attempt > 1) log.success(`Fetch berhasil pada attempt ${attempt}`);

      return res;
    } catch (err) {
      clearTimeout(timer);

      const reason = err.name === 'AbortError' ? '⏳ Timeout' : err.message;

      log.warning(`Fetch error (${reason}) attempt ${attempt}/${maxRetries}`);

      if (attempt < maxRetries) {
        await delay(retryDelay);
        continue;
      }

      log.error(`Fetch gagal setelah ${maxRetries} percobaan → abort`);
      throw err;
    }
  }
}
