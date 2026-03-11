// esm-verify.js
import axios from 'axios';

const url = 'https://www.b402.ai/api/api/v1/auth/web3/verify';

const headers = {
  accept: '*/*',
  'accept-language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
  'content-type': 'application/json',
  'ngrok-skip-browser-warning': 'true',
  priority: 'u=1, i',
  'sec-ch-ua': '"Chromium";v="142", "Google Chrome";v="142", "Not_A Brand";v="99"',
  'sec-ch-ua-mobile': '?0',
  'sec-ch-ua-platform': '"Windows"',
  'sec-fetch-dest': 'empty',
  'sec-fetch-mode': 'cors',
  'sec-fetch-site': 'same-origin',
  // jika kamu mau kirim cookie, biarkan header cookie di sini (atau kelola via axios.defaults.headers)
  cookie:
    'wagmi.recentConnectorId="io.metamask"; wagmi.store={"state":{"connections":{"__type":"Map","value":[["cf2b370f1b1",{"accounts":["0x64C1716514C150844820316b48217A10BbA9BF04"],"chainId":56,"connector":{"id":"io.metamask","name":"MetaMask","type":"injected","uid":"cf2b370f1b1"}}]]},"chainId":56,"current":"cf2b370f1b1"},"version":2}',
  Referer: 'https://www.b402.ai/experience-b402',
};

// body object (tidak perlu JSON.stringify; axios akan otomatis)
const data = {
  walletType: 'evm',
  walletAddress: '0x64C1716514C150844820316b48217A10BbA9BF04',
  signature:
    '0x792c4309a605274632eca9b81d544a48dc3540664d57409d1cb308f8d8f1a69a3cd90144d2a02bd47066d571ca82bc873872b726fbb395aa139e1caa85a033c11b',
  lid: '3baf691c-f111-4352-a11d-421257d889d0',
  clientId: 'b402-s7chg25x',
};

async function verify() {
  try {
    const resp = await axios.post(url, data, { headers });
    console.log('✅ Status:', resp.status);
    console.log('✅ Response data:', resp.data);
  } catch (err) {
    if (err.response) {
      console.error('❌ Request failed:', err.response.status, err.response.data);
    } else {
      console.error('⚠️ Network/error:', err.message);
    }
  }
}

verify();
