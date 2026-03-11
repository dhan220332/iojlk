// import axios from 'axios';

// /* ===================== AXIOS INSTANCE ===================== */
// const api = axios.create({
//   baseURL: 'https://prod-api-backend.kgen.io',
//   timeout: 15000,
//   headers: {
//     accept: 'application/json',
//     'content-type': 'application/json',
//     source: 'website',
//     Referer: 'https://rkade.kgen.io/',
//   },
// });

// /* ===================== SPIN WHEEL ===================== */
// export const spinWheel = async ({ token, amount = 500, currency = 'k_point' } = {}) => {
//   const { data } = await api.post(
//     '/rkade/kgen/v2/spin/wheel',
//     {
//       game: 'wheel',
//       bet: { amount, currency },
//     },
//     {
//       headers: { authorization: `Bearer ${token}` },
//     }
//   );

//   // ✅ ambil spinId langsung
//   const spinId = data?.data?.spinId;

//   return {
//     spinId,
//     raw: data,
//   };
// };

// /* ===================== GET SPIN RESULT ===================== */
// export const getSpinResult = async ({ token, spinId }) => {
//   const { data } = await api.get(`/rkade/kgen/v2/spin/wheel/${spinId}`, {
//     headers: { authorization: `Bearer ${token}` },
//   });

//   return data;
// };

// /* ===================== POLLING SPIN ===================== */
// const delay = (ms) => new Promise((r) => setTimeout(r, ms));

// export const waitSpinResult = async ({ token, spinId, interval = 1500, maxTry = 10 }) => {
//   for (let i = 1; i <= maxTry; i++) {
//     const res = await getSpinResult({ token, spinId });

//     const status = res?.data?.status;
//     console.log(`🎰 Spin ${spinId} → ${status} (try ${i})`);

//     if (status !== 'processing') {
//       return res; // ✅ selesai
//     }

//     await delay(interval);
//   }

//   throw new Error('Spin result timeout');
// };

// const token =
//   'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6IkpXYWczdVdLSUVxdTkyck9IN3dFNURKaGlGUnd3clgzaC1fQ0VlRzRWa2MifQ.eyJ1c2VybmFtZSI6ImQxMTYzYTIyLTZhOWEtNDNkMC1iMzdlLTU0MjZlZTE2MWE1OCIsInN1YiI6ImQxMTYzYTIyLTZhOWEtNDNkMC1iMzdlLTU0MjZlZTE2MWE1OCIsInRva2VuX3VzZSI6ImFjY2VzcyIsImlhdCI6MTc2ODIwNTA2MCwiZXhwIjoxNzY4MjA4NjYwLCJpc3MiOiJwcm9kLWFwaS1iYWNrZW5kIn0.bhyOeEXZc3A8k_A37XK0MGWtcqwZrj2tVWzH7t49bA0Ip4FbuLJhtiaXdIxtDFcnARJ8L_rLWO4VhltLupFlSGHPc2Uo7kCkk8_wErXCEpZcqrXz1vuSuLKf1Bvok50mMY6ODpGvNhKZLqhJgaCrajB31B88xyjcvwFl7UobLU9CZRQfml9IDY1CIUIq3cfAeaYJdHeppZ1XH1gTx7zAkRld36i0yaeimBKteaEnlWLq1paY7LhAVMnEXrrmGXt-WhjN077ZRkmbNb6CZ8lJBUy2DbvmK0SsFSzplxr0yl6096ZHAcmzi1y9LhiDuHUjstPqaBzaMjezC-61EfF3Vg';

// // 1️⃣ Spin
// const { spinId } = await spinWheel({ token });
// console.log('🆔 Spin ID:', spinId);

// // 2️⃣ Tunggu hasil
// const result = await waitSpinResult({
//   token,
//   spinId,
// });

// console.log('🏆 Final Result:', result);

import axios from 'axios';

/* ===================== AXIOS INSTANCE ===================== */
const api = axios.create({
  baseURL: 'https://prod-api-backend.kgen.io',
  timeout: 15000,
  headers: {
    accept: 'application/json',
    'content-type': 'application/json',
    source: 'website',
    Referer: 'https://rkade.kgen.io/',
  },
});

const authHeader = (token) => ({
  headers: { authorization: `Bearer ${token}` },
});

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

/* ===================== GET BALANCE ===================== */
export const getBalance = async (token) => {
  const { data } = await api.get('/rkade/kgen/v2/balance', authHeader(token));

  return data?.data?.balances?.k_point?.balance ?? 0;
};

/* ===================== SPIN ===================== */
export const spinWheel = async ({ token, amount = 500, currency = 'k_point' }) => {
  const { data } = await api.post(
    '/rkade/kgen/v2/spin/wheel',
    {
      game: 'wheel',
      bet: { amount, currency },
    },
    authHeader(token)
  );

  return data?.data?.spinId;
};

/* ===================== GET SPIN RESULT ===================== */
export const getSpinResult = async ({ token, spinId }) => {
  const { data } = await api.get(`/rkade/kgen/v2/spin/wheel/${spinId}`, authHeader(token));

  return data?.data;
};

/* ===================== WAIT SPIN ===================== */
export const waitSpinResult = async ({ token, spinId, interval = 1500 }) => {
  while (true) {
    const result = await getSpinResult({ token, spinId });

    if (result.status !== 'processing') {
      console.log(result);
      return result;
    }

    await delay(interval);
  }
};

/* ===================== AUTO SPIN LOOP ===================== */
export const autoSpinByBalance = async ({ token, betAmount = 500, delayAfterSpin = 2000 }) => {
  let balance = await getBalance(token);
  console.log(`💰 Balance awal: ${balance} K-Point`);

  let round = 1;

  while (balance >= betAmount) {
    console.log(`\n🎯 Spin #${round}`);
    console.log(`➡️ Bet: ${betAmount} | Balance: ${balance}`);

    const spinId = await spinWheel({
      token,
      amount: betAmount,
    });

    console.log(`🆔 Spin ID: ${spinId}`);

    const result = await waitSpinResult({
      token,
      spinId,
    });

    console.log(`🏁 Status: ${result.status}`);
    // console.log(`🎁 Result:`, result.visualResult);

    // update balance
    balance = await getBalance(token);
    console.log(`💰 Balance terbaru: ${balance}`);

    round++;
    await delay(delayAfterSpin);
  }

  console.log('\n⛔ Balance tidak cukup, auto spin berhenti');
};

const token =
  'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6InYyIn0.eyJ1c2VybmFtZSI6ImVjM2VhMDZmLTFiOTctNDk2NS05YjA3LTcyOWRhZGVkNDdkZCIsInN1YiI6ImVjM2VhMDZmLTFiOTctNDk2NS05YjA3LTcyOWRhZGVkNDdkZCIsInRva2VuX3VzZSI6ImFjY2VzcyIsImlhdCI6MTc3MDkwNTgwNSwiZXhwIjoxNzcwOTA5NDA1LCJpc3MiOiJwcm9kLWFwaS1iYWNrZW5kIn0.LFcmw1iFxKMf8ZK4hTxopazoN0xHNVOqR-W_dbpofu8vkFP6-4DI9Wpb96k2Kmex58muE-hVe7hikiXVnQ0nrKoK40YCeqaE56yAX5gtIz4oJEM8m8HnDHAnmXXkGDynfO1jOqxlZiRSV8qg39z-iReBLKhmfo1A4Jkc5tpn8KJABY5spc2lIVkbq5Nug2DQizAnxNi_ylTkCTh0X_have6kc9gBBUWKMxJv8q2pWJ99iBhWdgDzUuBGN4mqercu8_P0bZthifDc3foVa02o5Lomat1Mt1e3jP1Kk_jgotxjFLWr2lq6zZOzK0SQtQl7o4vs8Jx1y9duXuJochjBTg';

await autoSpinByBalance({
  token,
  betAmount: 500,
});
