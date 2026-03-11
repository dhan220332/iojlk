import { Keypair } from '@solana/web3.js';
import axios from 'axios';
import bs58 from 'bs58';
import nacl from 'tweetnacl';

// =====================
// 1. PRIVATE KEY ANDA
// =====================
const PRIVATE_KEY =
  '4RFZuc4crJFZ7FGm43r7YZ5G89vPGnXP9J9YTFMHFFLL8VN7vFkFvBzq4dY4b28ZhMpBv34g2hRv67AuyPq2Ciu4';

// load wallet
const wallet = Keypair.fromSecretKey(bs58.decode(PRIVATE_KEY));
const walletAddress = wallet.publicKey.toBase58();

console.log('Wallet:', walletAddress);

// =====================
// Axios instance (lebih rapi)
// =====================
const api = axios.create({
  baseURL: 'https://mxrtoken.com',
  headers: {
    'content-type': 'application/json',
    accept: '*/*',
    referer: 'https://mxrtoken.com/airdrop',
    cookie:
      '_ga=GA1.1.1503422816.1768438134; GAESA=CpoBMDA1ZWI2OTc0YzM4NGI0ZTdlY2I5YmI2OGI3OWY0YjQwYjJkNWRlODMyOWQwYzUyNGJhNGJkZjg3OTZlMWZlNTlmOWZhNTI0NWE0YWU0NGVlY2Y5ZjIzOTczMGI4ZTY0ZTc5Yjg5YmRjNGVlNTZlZTZiMzc0ZDA3NGZkMDc2NDQ3MjYzZDg2ODE0ZjQyMGNhODRhYTcyMTQ1MBDAkdz7uzM; _ga_JTLVRNK4K4=GS2.1.s1768443813$o2$g1$t1768443965$j50$l0$h0', // cookie valid
  },
  timeout: 15000,
});

// =====================
// 2. Prepare claim (nonce)
// =====================
const { data: prepare } = await api.post('/api/airdrop/prepare-claim', { walletAddress });

const { nonce, timestamp = Date.now() } = prepare;
if (!nonce) throw new Error('Nonce tidak ditemukan');

console.log('Nonce:', nonce);

// =====================
// 3. Build & sign message
// =====================
const message = `MXR Airdrop Claim
Wallet: ${walletAddress}
Timestamp: ${timestamp}
Nonce: ${nonce}`;

const signature = bs58.encode(
  nacl.sign.detached(new TextEncoder().encode(message), wallet.secretKey)
);

// =====================
// 4. Claim
// =====================
const { data: result } = await api.post('/api/airdrop/claim', {
  walletAddress,
  signature,
  message,
});

console.log('Result:', result);
