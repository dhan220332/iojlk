import axios from 'axios';

/* ===================== AXIOS INSTANCE ===================== */
const api = axios.create({
  baseURL: 'https://prod-api-backend.kgen.io',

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

/* ===================== ERROR FILTER ===================== */
const isHtmlResponse = (err) => {
  const ct = err?.response?.headers?.['content-type'];
  return typeof ct === 'string' && ct.includes('text/html');
};

const safeErrorMessage = (err) => {
  if (isHtmlResponse(err)) return '[HTML response skipped]';

  const data = err?.response?.data;

  if (typeof data === 'string') {
    return data.length > 200 ? data.slice(0, 200) + '...' : data;
  }

  if (typeof data === 'object' && data !== null) {
    return data.message || JSON.stringify(data);
  }

  return err.message || 'Unknown error';
};

/* ===================== RETRY FOREVER ===================== */
const retryForever = async (fn, { label = 'request', delayMs = 2000 } = {}) => {
  let attempt = 1;

  while (true) {
    try {
      return await fn();
    } catch (err) {
      const status = err?.response?.status;
      const msg = safeErrorMessage(err);

      console.log(
        `🔄 ${label} error | attempt ${attempt}`,
        status ? `| status ${status}` : '',
        '|',
        msg
      );

      attempt++;
      await delay(delayMs);
    }
  }
};

/* ===================== GET BALANCE ===================== */
export const getBalance = async (token) =>
  retryForever(
    async () => {
      const { data } = await api.get('/rkade/kgen/v2/balance', authHeader(token));

      return data?.data?.balances?.k_point?.balance ?? 0;
    },
    { label: 'getBalance' }
  );

/* ===================== SPIN ===================== */
export const spinWheel = async ({ token, amount = 500, currency = 'k_point' }) =>
  retryForever(
    async () => {
      const { data } = await api.post(
        '/rkade/kgen/v2/spin/wheel',
        {
          game: 'wheel',
          bet: { amount, currency },
        },
        authHeader(token)
      );

      return data?.data?.spinId;
    },
    { label: 'spinWheel' }
  );

/* ===================== GET SPIN RESULT ===================== */
export const getSpinResult = async ({ token, spinId }) =>
  retryForever(
    async () => {
      const { data } = await api.get(`/rkade/kgen/v2/spin/wheel/${spinId}`, authHeader(token));

      return data?.data;
    },
    {
      label: 'getSpinResult',
      delayMs: 1500,
    }
  );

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

    balance = await getBalance(token);
    console.log(`💰 Balance terbaru: ${balance}`);

    round++;
    await delay(delayAfterSpin);
  }

  console.log('\n⛔ Balance tidak cukup, auto spin berhenti');
};

/* ===================== RUN ===================== */
const token =
  'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCIsImtpZCI6InYyIn0.eyJ1c2VybmFtZSI6IjA0Y2M5YzI2LTU0ZTQtNDBlZS04M2E5LWZmNDY1NzY3NTRiZiIsInN1YiI6IjA0Y2M5YzI2LTU0ZTQtNDBlZS04M2E5LWZmNDY1NzY3NTRiZiIsInRva2VuX3VzZSI6ImFjY2VzcyIsImlhdCI6MTc2OTMxODMyMywiZXhwIjoxNzY5MzIxOTIzLCJpc3MiOiJwcm9kLWFwaS1iYWNrZW5kIn0.V1PHmuUVstXO6AUkqG8AHWEUmDnaXoEEpN_HCsphNbcJBr4_t9cHqrN8eOrOIVSKk9xSR5I9Is6E53H4G7Z4VUxV8xc-WjGRsnLB3QABV7gB_DoHspvslcseg7uqezzi-25f8htH6G_JfmTeM38nsdeKNtLByVYKMe1sRKIyxm-U0ws19CQz_GbUQNY3bmKJkUOVc53vO9Xuu05mDFifHfAHiNMrcjbYfQPNf0vz2AXNl4i_zBdZ585eLU33iiqtwCrGiV7-MHU_VpUK17B_fulueydzhbLqY5ZnCGT7djTGB2Gqi2y70Bc1QeP-quy8VdNYjFJHQbiNAy_wW6oakA';

await autoSpinByBalance({
  token,
  betAmount: 100,
});
