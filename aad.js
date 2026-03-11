import * as bitcoin from 'bitcoinjs-lib';
import ECPairFactory from 'ecpair';
import fs from 'fs';
import * as ecc from 'tiny-secp256k1';

bitcoin.initEccLib(ecc);
const ECPair = ECPairFactory(ecc);

const network = bitcoin.networks.bitcoin;

// ========== CONFIG ========== //
const TOTAL = 100; // jumlah wallet dibuat
// ============================ //

function appendToFile(filename, content) {
  fs.appendFileSync(filename, content + '\n', 'utf8');
}

function generateWallet() {
  const keyPair = ECPair.makeRandom({ network });

  const privateKeyWIF = keyPair.toWIF();

  const { address } = bitcoin.payments.p2wpkh({
    pubkey: keyPair.publicKey,
    network,
  });

  return { privateKeyWIF, address };
}

function main() {
  console.log(`🔧 Membuat ${TOTAL} wallet Bitcoin...\n`);

  for (let i = 1; i <= TOTAL; i++) {
    const wallet = generateWallet();

    appendToFile('wif.txt', wallet.privateKeyWIF);
    appendToFile('address.txt', wallet.address);

    console.log(`#${i} 🗝️ WIF: ${wallet.privateKeyWIF}`);
    console.log(`    📮 Address: ${wallet.address}\n`);
  }

  console.log('🎉 Selesai! Semua wallet disimpan ke wif.txt & address.txt');
}

main();
