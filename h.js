import axios from 'axios';
import { wrapper } from 'axios-cookiejar-support';
import { Wallet } from 'ethers';
import { CookieJar } from 'tough-cookie';

/* ================================
   CONFIG
================================ */
const PRIVY_BASE = 'https://privy.clashofcoins.com';
const API_BASE = 'https://api.clashofcoins.com';

const APP_ID = 'cm2tj674t004hp714qtb6f0zr';
const CA_ID = 'e52e5541-e430-4c75-81fe-b4df213d2008';

/* ================================
   COOKIE JAR (SHARED)
================================ */
const jar = new CookieJar();

/* ================================
   AXIOS PRIVY
================================ */
const privyApi = wrapper(
  axios.create({
    baseURL: PRIVY_BASE,
    timeout: 20000,
    jar,
    withCredentials: true,
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'privy-app-id': APP_ID,
      'privy-ca-id': CA_ID,
      'privy-client': 'react-auth:2.0.1',
      origin: 'https://clashofcoins.com',
      Referer: 'https://clashofcoins.com/',
    },
  })
);

/* ================================
   AXIOS JOIN
================================ */
const joinApi = wrapper(
  axios.create({
    baseURL: API_BASE,
    timeout: 20000,
    jar,
    withCredentials: true,
    headers: {
      accept: '*/*',
      origin: 'https://clashofcoins.com',
      Referer: 'https://clashofcoins.com/',
    },
  })
);

/* ================================
   MAIN FLOW
================================ */
async function main() {
  try {
    // 1️⃣ Generate Wallet
    const wallet = Wallet.createRandom();
    console.log('Wallet:', wallet.mnemonic);

    // 2️⃣ INIT SIWE
    const initRes = await privyApi.post('/api/v1/siwe/init', {
      address: wallet.address,
    });

    const nonce = initRes.data.nonce;
    const message = `clashofcoins.com wants you to sign in with your Ethereum account:\n${wallet.address}\n\nBy signing, you are proving you own this wallet and logging in. This does not initiate a transaction or cost any fees.\n\nURI: https://clashofcoins.com\nVersion: 1\nChain ID: 8453\nNonce: ${nonce}\nIssued At: 2026-02-18T20:45:46.964Z\nResources:\n- https://privy.io`;
    if (!message) throw new Error('Message not found from init');

    console.log('\nSIWE MESSAGE RECEIVED\n');

    // 3️⃣ SIGN
    const signature = await wallet.signMessage(message);

    // 4️⃣ AUTHENTICATE
    const authRes = await privyApi.post('/api/v1/siwe/authenticate', {
      message,
      signature,
      chainId: 'eip155:8453',
      walletClientType: 'metamask',
      connectorType: 'injected',
      mode: 'login-or-sign-up',
    });

    console.log('\nAUTH SUCCESS\n');

    // 🔎 cek response
    console.log(authRes.data);

    const token = authRes.data.identity_token || authRes.data.token || authRes.data.access_token;

    if (!token) throw new Error('Token not found in auth response');

    // 5️⃣ JOIN AGENTIC
    const joinRes = await joinApi.post(
      '/api/agentic/join',
      {},
      {
        headers: {
          authorization: token, // TANPA Bearer sesuai browser
        },
      }
    );

    console.log('\nJOIN SUCCESS\n');
    console.log(joinRes.data);
  } catch (err) {
    if (err.response) {
      console.error('\nSTATUS:', err.response.status);
      console.error('DATA:', err.response.data);
      console.error('HEADERS:', err.response.headers);
    } else {
      console.error('ERROR:', err.message);
    }
  }
}

main();
