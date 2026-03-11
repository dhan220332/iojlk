import axios from 'axios';
import * as bitcoin from 'bitcoinjs-lib';
import * as bitcoinMessage from 'bitcoinjs-message';
import ECPairFactory from 'ecpair';
import * as ecc from 'tiny-secp256k1';

bitcoin.initEccLib(ecc);
const ECPair = ECPairFactory(ecc);

const network = bitcoin.networks.bitcoin;

// ====== DAFTAR WALLET ====== //
const wallets = [
  {
    wif: 'Kz6sLz2rjYhgviiaw1DnsgyrFM8hNSJu2LSZKjB9MTnqkYENaabY',
    address: 'bc1pp890nnq0n8l0ve59hn28ysvjg8d5ymhagssp2wr9gjjrntamcpxqyzjt40',
  },
  {
    wif: 'L4EdixyQ5X8SPAMQPaQ7ekYdGNFURYiRmB97jW11c5fkeheXqzEr',
    address: 'bc1prm84qks80n0ulddv25eygh62dn5ce6wzskpf7t6tpm73gsphgreqysy4y5',
  },
  {
    wif: 'L1gRtucrgyQmTYCnfGxNFAiuRYNnTDV8LH7MSAD2X9D3VCtYNdvj',
    address: 'bc1p4aa47vhdw6q4furgsvgnx2pclwrfdv6n3xqpjjsqgufnpql8t6ms3gqlws',
  },
];
// ============================ //

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function runForWallet(wallet) {
  const keyPair = ECPair.fromWIF(wallet.wif, network);

  const timestamp = Date.now();
  const isoTime = new Date(timestamp).toISOString();
  const message = `I am connecting my wallet at ${isoTime}`;
  const privateKeyBuffer = Buffer.from(keyPair.privateKey);

  const signature = bitcoinMessage
    .sign(message, privateKeyBuffer, keyPair.compressed)
    .toString('base64');

  const data = { signature, timestamp };
  const url = `https://code-api.thunderbolt.lt/api/v1/participants/${wallet.address}`;
  const headers = {
    accept: 'application/json, text/plain, */*',
    'content-type': 'application/json',
    Referer: 'https://code.thunderbolt.lt/',
  };

  console.log(`\n📨 Mengirim request untuk: ${wallet.address}`);
  console.log('📦 Payload:', data);

  try {
    const res = await axios.post(url, data, { headers });
    console.log('✅ Response:', res.data);

    if (res.data?.data?.lucky) {
      console.log('🎉 Address BERUNTUNG:', res.data.data);
    }
  } catch (err) {
    if (err.response) {
      console.error('❌ Error:', err.response.status, err.response.data);
    } else {
      console.error('⚠️ Error:', err.message);
    }
  }
}

async function mainLoop() {
  while (true) {
    console.log('\n=========================');
    console.log('🚀 MULAI 1 PUTARAN LOOP');
    console.log('=========================\n');

    // 🔁 Jalankan satu per satu
    for (const wallet of wallets) {
      await runForWallet(wallet);
    }

    console.log('\n⏳ Semua akun sudah selesai. Menunggu 1 jam...\n');
    await sleep(3600000); // 1 jam

    console.log('🔁 Mengulangi putaran berikutnya...\n');
  }
}

mainLoop();
