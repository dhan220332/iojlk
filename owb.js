import axios from 'axios';
import { wrapper } from 'axios-cookiejar-support';
import { Wallet } from 'ethers';
import { CookieJar } from 'tough-cookie';

const jar = new CookieJar();

const client = wrapper(
  axios.create({
    jar,
    withCredentials: true,
  })
);
// ==========================================
// HEADERS (TETAP SAMA)
// ==========================================
const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Linux; Android 9; SM-G960N Build/PQ3A.190705.09121607; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/124.0.6367.82 Mobile Safari/537.36',
  Accept: 'application/json',
  'Accept-Encoding': 'gzip, deflate, br, zstd',
  'Content-Type': 'application/json',
  'sec-ch-ua': '"Chromium";v="124", "Android WebView";v="124", "Not-A.Brand";v="99"',
  'privy-ca-id': '0d2ade3f-0356-43d7-b2de-6cdba9d90d67',
  'privy-client': 'react-auth:2.25.0',
  'sec-ch-ua-mobile': '?1',
  'privy-app-id': 'cm2tj674t004hp714qtb6f0zr',
  'sec-ch-ua-platform': '"Android"',
  origin: 'https://baseapp.clashofcoins.com',
  'x-requested-with': 'org.toshi',
  'sec-fetch-site': 'same-site',
  'sec-fetch-mode': 'cors',
  'sec-fetch-dest': 'empty',
  referer: 'https://baseapp.clashofcoins.com/',
  'accept-language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
  priority: 'u=1, i',
  Cookie: '__cf_bm=ISI_COOKIE_KAMU; _cfuvid=ISI_COOKIE_KAMU',
};

// ==========================================
// FUNCTION 1 — INIT (Generate + Get Nonce)
// ==========================================
async function siweInitAuto() {
  const wallet = Wallet.createRandom();
  const address = wallet.address;

  const url = 'https://privy.clashofcoins.com/api/v1/siwe/init';

  const response = await client.post(
    url,
    { address },
    {
      headers: HEADERS,
    }
  );

  return {
    privateKey: wallet.privateKey,
    address,
    nonce: response.data.nonce,
    expires_at: response.data.expires_at,
  };
}

// ==========================================
// FUNCTION 2 — AUTHENTICATE
// ==========================================
async function siweAuthenticate(privateKey, address, nonce) {
  const wallet = new Wallet(privateKey);

  // ⚠️ MESSAGE TIDAK DIUBAH SAMA SEKALI
  const message = `baseapp.clashofcoins.com wants you to sign in with your Ethereum account:\n${address}\n\nBy signing, you are proving you own this wallet and logging in. This does not initiate a transaction or cost any fees.\n\nURI: https://baseapp.clashofcoins.com\nVersion: 1\nChain ID: 8453\nNonce: ${nonce}\nIssued At: 2026-02-20T20:32:27.341Z\nResources:\n- https://privy.io`;

  const signature = await wallet.signMessage(message);

  const url = 'https://privy.clashofcoins.com/api/v1/siwe/authenticate';

  const response = await axios.post(
    url,
    {
      message,
      signature,
      chainId: 'eip155:8453',
      walletClientType: 'base_account',
      connectorType: 'base_account',
      mode: 'login-or-sign-up',
    },
    { headers: HEADERS }
  );

  return response;
}

async function join(token) {
  const url = 'https://api.clashofcoins.com/api/agentic/join';

  const response = await axios.post(
    url,
    {},
    {
      headers: {
        ...HEADERS,
        Authorization: `Bearer ${token}`, // tambahkan token di sini
      },
    }
  );

  console.log('Join Status:', response.status);
  console.log('Join Response:', response.data);

  return response.data;
}

// ==========================================
// RUN FLOW
// ==========================================
(async () => {
  try {
    const initData = await siweInitAuto();

    console.log('Address:', initData.address);
    console.log('Private Key:', initData.privateKey);
    console.log('Nonce:', initData.nonce);

    const auth = await siweAuthenticate(initData.privateKey, initData.address, initData.nonce);

    console.log('Auth Status:', auth.status);
    console.log('Auth Response:', auth.data.token);

    join(auth.data.token);
  } catch (err) {
    console.error('Error:', err.response?.data || err.message);
  }
})();
