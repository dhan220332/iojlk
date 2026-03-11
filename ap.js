import axios from 'axios'
;

let data = JSON.stringify({
  fid: 'd3kneDVNQ2ysP1gsFQn4lG',
  appId: '1:1037184796297:android:5c766dab76cccb0e',
  authVersion: 'FIS_v2',
  sdkVersion: 'a:18.0.0',
});

let config = {
  method: 'POST',
  url: 'https://firebaseinstallations.googleapis.com/v1/projects/fore-app/installations',
  headers: {
    'User-Agent':
      'Dalvik/2.1.0 (Linux; U; Android 9; ROG Phone 7 Ultimate Build/PQ3A.190605.09261140)',
    Connection: 'Keep-Alive',
    Accept: 'application/json',
    'Accept-Encoding': 'gzip',
    'Content-Type': 'application/json',
    'Content-Encoding': 'gzip',
    'Cache-Control': 'no-cache',
    'X-Android-Package': 'coffee.fore2.fore',
    'x-firebase-client': 'H4sIAAAAAAAAAKtWykhNLCpJSk0sKVayio7VUSpLLSrOzM9TslIyUqoFAFyivEQfAAAA',
    'X-Android-Cert': '39015059CF105610581EC4248474EF12EEC19BEA',
    'x-goog-api-key': 'AIzaSyClHYLQNqkfM1kLfPEx4Zc-idTFoLSG57E',
  },
  data: data,
};

axios
  .request(config)
  .then((response) => console.log(response.data))
  .catch((error) => console.log('error', error));






  