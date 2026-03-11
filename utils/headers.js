// import Log from './log.js';
// const log = new Log();

// export async function getAuthHeaders(extra = {}) {
//   try {
//     // 🔍 Ambil semua cookie dari domain wurk.fun
//     const cookies = await chrome.cookies.getAll({ domain: 'wurk.fun' });
//     if (!cookies?.length) {
//       log.log('⚠️ Tidak ada cookie ditemukan untuk wurk.fun.', '#ff9');
//     }

//     // 🔑 Gabungkan semua cookie menjadi string
//     const cookieStr = cookies.map((c) => `${c.name}=${c.value}`).join('; ');
//     const xsrfToken = cookies.find((c) => c.name === 'XSRF-TOKEN')?.value || '';

//     // 🧩 Header mirip Chrome asli (sesuai verifyComment)
//     const headers = {
//       accept: '*/*',
//       'accept-language': 'en-US,en;q=0.9',
//       'content-type': 'application/json',
//       priority: 'u=1, i',
//       'sec-ch-ua': '"Google Chrome";v="141", "Not?A_Brand";v="8", "Chromium";v="141"',
//       'sec-ch-ua-mobile': '?0',
//       'sec-ch-ua-platform': '"Windows"',
//       'sec-fetch-dest': 'empty',
//       'sec-fetch-mode': 'cors',
//       'sec-fetch-site': 'same-origin',
//       'x-csrf-token': xsrfToken,
//       cookie: cookieStr,
//       ...extra, // opsional tambahan dari pemanggil
//     };

//     return headers;
//   } catch (err) {
//     log.log(`❌ Gagal ambil auth headers: ${err.message}`, '#f66');
//     return {
//       accept: '*/*',
//       'content-type': 'application/json',
//     };
//   }
// }

import Log from './log.js';
const log = new Log();

export async function getAuthHeaders(extra = {}) {
  try {
    // log.action('Mengambil cookie dan membuat auth headers...');

    // Ambil semua cookie dari domain wurk.fun
    const cookies = await chrome.cookies.getAll({ domain: 'wurk.fun' });

    if (!cookies?.length) {
      log.warning('Tidak ada cookie ditemukan untuk wurk.fun.');
    } else {
      log.info(`Cookie ditemukan: ${cookies.length} item.`);
    }

    // Gabungkan cookie ke string
    const cookieStr = cookies.map((c) => `${c.name}=${c.value}`).join('; ');

    const xsrfToken = cookies.find((c) => c.name === 'XSRF-TOKEN')?.value || '';

    // if (!xsrfToken) {
    //   log.warning('XSRF-TOKEN tidak ditemukan dalam cookie.');
    // } else {
    //   log.success('XSRF-TOKEN berhasil ditemukan.');
    // }

    // Header Chrome-style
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
      ...extra,
    };

    // log.success('Auth headers berhasil dibuat.');
    return headers;
  } catch (err) {
    log.error(`Gagal mengambil auth headers: ${err.message}`);

    // fallback minimal
    return {
      accept: '*/*',
      'content-type': 'application/json',
    };
  }
}
