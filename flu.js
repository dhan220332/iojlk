import axios from 'axios';

const URL = 'https://testnet.fluton.io/';

async function sendRequest() {
  const body =
    '------WebKitFormBoundaryDpsBwXNIRPasaPuf\r\n' +
    'Content-Disposition: form-data; name="1_walletAddress"\r\n\r\n' +
    '0xa8Ed48980f015D399601c6E242bAC1c296197304\r\n' +
    '------WebKitFormBoundaryDpsBwXNIRPasaPuf\r\n' +
    'Content-Disposition: form-data; name="1_referralCode"\r\n\r\n' +
    'XUFTAR\r\n' +
    '------WebKitFormBoundaryDpsBwXNIRPasaPuf\r\n' +
    'Content-Disposition: form-data; name="0"\r\n\r\n' +
    '["$K1"]\r\n' +
    '------WebKitFormBoundaryDpsBwXNIRPasaPuf--\r\n';

  return axios.post(URL, body, {
    headers: {
      accept: 'text/x-component',
      'content-type': 'multipart/form-data; boundary=----WebKitFormBoundaryDpsBwXNIRPasaPuf',
      'next-action': '40c007d658fb7a84204b9e022802227a2fa4164656',
      'next-router-state-tree':
        '%5B%22%22%2C%7B%22children%22%3A%5B%22(client)%22%2C%7B%22children%22%3A%5B%22__PAGE__%22%2C%7B%7D%2Cnull%2Cnull%5D%7D%2Cnull%2Cnull%2Ctrue%5D%7D%2Cnull%2Cnull%5D',
      'sec-ch-ua': '"Not(A:Brand";v="8", "Chromium";v="144", "Google Chrome";v="144"',
      'sec-ch-ua-mobile': '?0',
      'sec-ch-ua-platform': '"Windows"',
      Referer: 'https://testnet.fluton.io/',
    },
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  let count = 0;

  while (true) {
    try {
      count++;
      const res = await sendRequest();
      console.log(`[${count}] SUCCESS | status:`, res.status);
    } catch (err) {
      console.log(`[${count}] ERROR |`, err.response?.status || err.message);
    }

    // delay opsional (misalnya 1 detik)
    await sleep(1000);
  }
}

main();
