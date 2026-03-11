import axios from 'axios';

const url = 'https://xchecks.io/api/checks/ywoi5mmkidlpyi/verify-visit-link';

const headers = {
  accept: '*/*',
  'accept-language': 'en-US,en;q=0.9',
  'content-type': 'application/json',
  priority: 'u=1, i',
  'sec-ch-ua': '"Google Chrome";v="143", "Chromium";v="143", "Not A(Brand";v="24"',
  'sec-ch-ua-mobile': '?0',
  'sec-ch-ua-platform': '"Windows"',
  'sec-fetch-dest': 'empty',
  'sec-fetch-mode': 'cors',
  'sec-fetch-site': 'same-origin',
  'x-csrf-token': 'ba477c165d434b5f2f3be3779b431a5d573740a7e51779fbd38c6f7cc39cbe5b',
  cookie:
    'xcheck.sid=s%3AC91Od5s3tfa691aRZvP3UML_6HD90h8X.UM1GBneaOT2FewQl9UdLbUwMSpjX6nLiQQFqZheCOPM; xcheck_csrf=ba477c165d434b5f2f3be3779b431a5d573740a7e51779fbd38c6f7cc39cbe5b',
  Referer: 'https://xchecks.io/claim/ywoi5mmkidlpyi',
};

const data = {
  conditionId: 'c53e95b1-47b7-444d-b204-f728578c8114',
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  let i = 0;

  while (true) {
    i++;

    axios
      .post(url, data, { headers })
      .then(() => {
        console.log(`[${i}] request sent`);
      })
      .catch((err) => {
        console.log(`[${i}] error`, err.response?.status);
      });

    // opsional: kecilkan atau hapus kalau mau super cepat
    await sleep(50);
  }
})();
