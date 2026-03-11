const axios = require('axios');

let config = {
  method: 'GET',
  url: 'https://api.fore.coffee/auth/get-token',
  headers: {
    'User-Agent': 'okhttp/4.11.0',
    'Accept-Encoding': 'gzip, deflate',
    'content-type': 'application/json',
    'access-token': '',
    'refresh-token': '',
    'app-version': '4.9.1',
    platform: 'android',
    'os-version': '9',
    'device-id': 'UnsupportedDeviceDetectedPossiblyEmulator',
    'invalid-device': '1',
    'device-model': 'ROG Phone 7 Ultimate',
    'secret-key': '0kFe6Oc3R1eEa2CpO2FeFdzElp',
    'appsflyer-id': '1762329364749-44237030295187188',
    'country-id': '2',
    timezone: '+07:00',
    rooted: 'true',
    language: 'id',
  },
};

axios
  .request(config)
  .then((response) => console.log(response.data))
  .catch((error) => console.log('error', error));

const resp = {
  status: 'success',
  statusCode: 200,
  payload: {
    access_token: '2819ebd3273b5bd952d78845393be165227871375a6f884474f12aba11b251fb',
    refresh_token: 'c6a34c419a8a226b937b672a014f11148bc57f40e861440e71d03b11357ebcc0',
  },
};

const axios = require('axios');

let config = {
  method: 'GET',
  url: 'https://api.fore.coffee/country/check',
  headers: {
    'User-Agent': 'okhttp/4.11.0',
    'Accept-Encoding': 'gzip, deflate',
    'content-type': 'application/json',
    'access-token': '2819ebd3273b5bd952d78845393be165227871375a6f884474f12aba11b251fb',
    'refresh-token': 'c6a34c419a8a226b937b672a014f11148bc57f40e861440e71d03b11357ebcc0',
    'app-version': '4.9.1',
    platform: 'android',
    'os-version': '9',
    'device-id': 'UnsupportedDeviceDetectedPossiblyEmulator',
    'invalid-device': '1',
    'device-model': 'ROG Phone 7 Ultimate',
    'secret-key': '0kFe6Oc3R1eEa2CpO2FeFdzElp',
    'appsflyer-id': '1762329364749-44237030295187188',
    'country-id': '2',
    timezone: '+07:00',
    rooted: 'true',
    language: 'id',
  },
};

axios
  .request(config)
  .then((response) => console.log(response.data))
  .catch((error) => console.log('error', error));

const resp2 = {
  status: 'success',
  statusCode: 200,
  payload: {
    hit_ipstack: true,
    country_id: 1,
    country_name: 'Indonesia',
    country_code_iso2: 'ID',
    country_code_iso3: 'IDN',
    country_phonecode: '+62',
    country_currency_code: 'IDR',
    country_currency_label: 'Rp',
    country_img: 'IMAGE_PATH_ORIGINALfore_countryimg_1698833917.png',
    country_is_popular: 1,
    default_language: 'id',
  },
};

const axios = require('axios');

let data = JSON.stringify({
  phone: '+6283854383569',
  country_id: 1,
});

let config = {
  method: 'POST',
  url: 'https://api.fore.coffee/auth/check-phone',
  headers: {
    'User-Agent': 'okhttp/4.11.0',
    'Accept-Encoding': 'gzip, deflate',
    'Content-Type': 'application/json',
    'access-token': '75f39b1814c628089db40e4a98715c02c4ec02fdbdc5ebb07c852990cb84851d',
    'refresh-token': 'd53b2c2f8477ef331e78ee53139e6bbff13f950771cf50e3440448936716fd0e',
    'app-version': '4.9.1',
    platform: 'android',
    'os-version': '9',
    'device-id': 'UnsupportedDeviceDetectedPossiblyEmulator',
    'invalid-device': '1',
    'device-model': 'ROG Phone 7 Ultimate',
    'secret-key': '0kFe6Oc3R1eEa2CpO2FeFdzElp',
    'appsflyer-id': '1762328024446-3466373952535039317',
    'country-id': '1',
    timezone: '+07:00',
    rooted: 'true',
    language: 'id',
    'push-token':
      'c7p5Xo5CSEe6JjO88tkIz2:APA91bHakLjZGNcF0dhEFnNmJtnip8IvVgOYwLUd2bNlb35O7ezUM49A4rTDskVn-drzLqbgN59UNlVqqy6PCMoMA45XvxlZxL90wa8OIGAE5Vhh-rVmonQ',
    'appsflyer-advertising-id': 'cbed9b50-cc23-4903-99f2-aeb697764fa5',
    'content-type': 'application/json; charset=utf-8',
  },
  data: data,
};

axios
  .request(config)
  .then((response) => console.log(response.data))
  .catch((error) => console.log('error', error));

const respponse1 = {
  status: 'success',
  statusCode: 200,
  payload: {
    is_registered: 0,
    pin_status: 0,
    validation_info: null,
  },
};

const axios = require('axios');

let data = JSON.stringify({
  phone: '+6283854383569',
  country_id: 1,
});

let config = {
  method: 'POST',
  url: 'https://api.fore.coffee/auth/req-login-code',
  headers: {
    'User-Agent': 'okhttp/4.11.0',
    'Accept-Encoding': 'gzip, deflate',
    'Content-Type': 'application/json',
    'access-token': '75f39b1814c628089db40e4a98715c02c4ec02fdbdc5ebb07c852990cb84851d',
    'refresh-token': 'd53b2c2f8477ef331e78ee53139e6bbff13f950771cf50e3440448936716fd0e',
    'app-version': '4.9.1',
    platform: 'android',
    'os-version': '9',
    'device-id': 'UnsupportedDeviceDetectedPossiblyEmulator',
    'invalid-device': '1',
    'device-model': 'ROG Phone 7 Ultimate',
    'secret-key': '0kFe6Oc3R1eEa2CpO2FeFdzElp',
    'appsflyer-id': '1762328024446-3466373952535039317',
    'country-id': '1',
    timezone: '+07:00',
    rooted: 'true',
    language: 'id',
    'push-token':
      'c7p5Xo5CSEe6JjO88tkIz2:APA91bHakLjZGNcF0dhEFnNmJtnip8IvVgOYwLUd2bNlb35O7ezUM49A4rTDskVn-drzLqbgN59UNlVqqy6PCMoMA45XvxlZxL90wa8OIGAE5Vhh-rVmonQ',
    'appsflyer-advertising-id': 'cbed9b50-cc23-4903-99f2-aeb697764fa5',
    'content-type': 'application/json; charset=utf-8',
  },
  data: data,
};

axios
  .request(config)
  .then((response) => console.log(response.data))
  .catch((error) => console.log('error', error));

const respponse2 = {
  status: 'success',
  statusCode: 200,
  payload: {
    code: 'auth002',
    en: 'An sms with the code has been sent to +6283854383569',
    id: 'Kode verifikasi telah dikirimkan melalui sms ke +6283854383569',
    text: 'Kode verifikasi telah dikirimkan melalui sms ke +6283854383569',
  },
};

const axios = require('axios');

let data = JSON.stringify({
  phone: '+6283854383569',
  code: '90530',
  name: 'ALIANDI',
  is_quick_register: false,
  referral_code: '',
  whatsapp: 1,
  country_id: 1,
});

let config = {
  method: 'POST',
  url: 'https://api.fore.coffee/auth/sign-up',
  headers: {
    'User-Agent': 'okhttp/4.11.0',
    'Accept-Encoding': 'gzip, deflate',
    'Content-Type': 'application/json',
    'access-token': '75f39b1814c628089db40e4a98715c02c4ec02fdbdc5ebb07c852990cb84851d',
    'refresh-token': 'd53b2c2f8477ef331e78ee53139e6bbff13f950771cf50e3440448936716fd0e',
    'app-version': '4.9.1',
    platform: 'android',
    'os-version': '9',
    'device-id': 'UnsupportedDeviceDetectedPossiblyEmulator',
    'invalid-device': '1',
    'device-model': 'ROG Phone 7 Ultimate',
    'secret-key': '0kFe6Oc3R1eEa2CpO2FeFdzElp',
    'appsflyer-id': '1762328024446-3466373952535039317',
    'country-id': '1',
    timezone: '+07:00',
    rooted: 'true',
    language: 'id',
    'push-token':
      'c7p5Xo5CSEe6JjO88tkIz2:APA91bHakLjZGNcF0dhEFnNmJtnip8IvVgOYwLUd2bNlb35O7ezUM49A4rTDskVn-drzLqbgN59UNlVqqy6PCMoMA45XvxlZxL90wa8OIGAE5Vhh-rVmonQ',
    'appsflyer-advertising-id': 'cbed9b50-cc23-4903-99f2-aeb697764fa5',
    'x-register-token': 'f8df0cbd7dd2836dba13582e799eae2483c8a10a43c760e6f80df406b6849985',
    'content-type': 'application/json; charset=utf-8',
  },
  data: data,
};

axios
  .request(config)
  .then((response) => console.log(response.data))
  .catch((error) => console.log('error', error));

const response3 = {
  status: 'success',
  statusCode: 200,
  payload: {
    code: 'success',
    en: 'Success',
    id: 'Success',
    text: 'Success',
  },
};

const axios = require('axios');

let data = JSON.stringify({});

let config = {
  method: 'POST',
  url: 'https://api.fore.coffee/user/terms/agree',
  headers: {
    'User-Agent': 'okhttp/4.11.0',
    'Accept-Encoding': 'gzip, deflate',
    'Content-Type': 'application/json',
    'access-token': '2819ebd3273b5bd952d78845393be165227871375a6f884474f12aba11b251fb',
    'refresh-token': 'c6a34c419a8a226b937b672a014f11148bc57f40e861440e71d03b11357ebcc0',
    'app-version': '4.9.1',
    platform: 'android',
    'os-version': '9',
    'device-id': 'UnsupportedDeviceDetectedPossiblyEmulator',
    'invalid-device': '1',
    'device-model': 'ROG Phone 7 Ultimate',
    'secret-key': '0kFe6Oc3R1eEa2CpO2FeFdzElp',
    'appsflyer-id': '1762329364749-44237030295187188',
    'country-id': '1',
    timezone: '+07:00',
    rooted: 'true',
    language: 'id',
    'push-token':
      'd3kneDVNQ2ysP1gsFQn4lG:APA91bGHAhmlffqcnGyRgmxyy3fLKP2YO36LifIlujq4sxWn5C2UYn8DLRg_5T-iah1NtsMVpsJS6QqlVitn_YdB6ObwoHi60VH3hRfwBNr0QIUv4D8BTak',
    'appsflyer-advertising-id': 'cbed9b50-cc23-4903-99f2-aeb697764fa5',
    'x-register-token': '18e067ac98f660cd170770fc424fcaa19dca96c9a81b23865f38d0f3f2d00058',
    'content-type': 'application/json; charset=utf-8',
  },
  data: data,
};

axios
  .request(config)
  .then((response) => console.log(response.data))
  .catch((error) => console.log('error', error));

const resp22 = {
  status: 'success',
  statusCode: 200,
  payload: {
    code: 'success',
    en: 'Success',
    id: 'Success',
    text: 'Success',
  },
};

const axios = require('axios');

let config = {
  method: 'GET',
  url: 'https://api.fore.coffee/user/profile',
  headers: {
    'User-Agent': 'okhttp/4.11.0',
    'Accept-Encoding': 'gzip, deflate',
    'content-type': 'application/json',
    'access-token': '2819ebd3273b5bd952d78845393be165227871375a6f884474f12aba11b251fb',
    'refresh-token': 'c6a34c419a8a226b937b672a014f11148bc57f40e861440e71d03b11357ebcc0',
    'app-version': '4.9.1',
    platform: 'android',
    'os-version': '9',
    'device-id': 'UnsupportedDeviceDetectedPossiblyEmulator',
    'invalid-device': '1',
    'device-model': 'ROG Phone 7 Ultimate',
    'secret-key': '0kFe6Oc3R1eEa2CpO2FeFdzElp',
    'appsflyer-id': '1762329364749-44237030295187188',
    'country-id': '1',
    timezone: '+07:00',
    rooted: 'true',
    language: 'id',
    'push-token':
      'd3kneDVNQ2ysP1gsFQn4lG:APA91bGHAhmlffqcnGyRgmxyy3fLKP2YO36LifIlujq4sxWn5C2UYn8DLRg_5T-iah1NtsMVpsJS6QqlVitn_YdB6ObwoHi60VH3hRfwBNr0QIUv4D8BTak',
    'appsflyer-advertising-id': 'cbed9b50-cc23-4903-99f2-aeb697764fa5',
    'x-register-token': '18e067ac98f660cd170770fc424fcaa19dca96c9a81b23865f38d0f3f2d00058',
  },
};

axios
  .request(config)
  .then((response) => console.log(response.data))
  .catch((error) => console.log('error', error));

const resp3 = {
  status: 'success',
  statusCode: 200,
  payload: {
    user_id: 6634760,
    country_id: 1,
    user_name: 'JUNI',
    user_gender: null,
    user_birthday: null,
    user_code: 'AFEAFE',
    user_email: null,
    user_email_verified: 0,
    user_tnc_confirm: 1,
    user_phone: '+6283873563833',
    user_img: null,
    user_lang: 'id',
    user_status: 'active',
    last_login: '2025-11-05 15:01:23',
    last_activity: null,
    user_wa_confirm: 1,
    user_email_confirm: 0,
    user_sms_confirm: 0,
    country_code_iso2: 'ID',
    created_date: '2025-11-05 15:01:23',
    updated_date: '2025-11-05 15:01:24',
    agreed_terms_version_id: '1.0.0',
    agreed_terms_version_sg: '1.0.0',
    agreed_privacy_policy_version_id: '1.0.0',
    agreed_privacy_policy_version_sg: '1.0.0',
    has_completed_requirement_orders: 0,
    need_to_agree_terms_and_conditions: false,
    need_to_agree_privacy_policy: false,
    is_show_vm: false,
    user_access_agent: '',
    is_google_sosmed: 0,
    features: [
      {
        feature_key: 'tnc',
        feature_status: 'active',
      },
      {
        feature_key: 'test_gradual_flag',
        feature_status: 'inactive',
      },
      {
        feature_key: 'ovo_snap',
        feature_status: 'active',
      },
    ],
  },
};

const axios = require('axios');

let data = JSON.stringify({
  pin: '220396',
  confirm_pin: '220396',
});

let config = {
  method: 'POST',
  url: 'https://api.fore.coffee/auth/pin',
  headers: {
    'User-Agent': 'okhttp/4.11.0',
    'Accept-Encoding': 'gzip, deflate',
    'Content-Type': 'application/json',
    'access-token': '2819ebd3273b5bd952d78845393be165227871375a6f884474f12aba11b251fb',
    'refresh-token': 'c6a34c419a8a226b937b672a014f11148bc57f40e861440e71d03b11357ebcc0',
    'app-version': '4.9.1',
    platform: 'android',
    'os-version': '9',
    'device-id': 'UnsupportedDeviceDetectedPossiblyEmulator',
    'invalid-device': '1',
    'device-model': 'ROG Phone 7 Ultimate',
    'secret-key': '0kFe6Oc3R1eEa2CpO2FeFdzElp',
    'appsflyer-id': '1762329364749-44237030295187188',
    'country-id': '1',
    timezone: '+07:00',
    rooted: 'true',
    language: 'id',
    'push-token':
      'd3kneDVNQ2ysP1gsFQn4lG:APA91bGHAhmlffqcnGyRgmxyy3fLKP2YO36LifIlujq4sxWn5C2UYn8DLRg_5T-iah1NtsMVpsJS6QqlVitn_YdB6ObwoHi60VH3hRfwBNr0QIUv4D8BTak',
    'appsflyer-advertising-id': 'cbed9b50-cc23-4903-99f2-aeb697764fa5',
    'x-register-token': '18e067ac98f660cd170770fc424fcaa19dca96c9a81b23865f38d0f3f2d00058',
    'content-type': 'application/json; charset=utf-8',
  },
  data: data,
};

axios
  .request(config)
  .then((response) => console.log(response.data))
  .catch((error) => console.log('error', error));

const repe = {
  status: 'success',
  statusCode: 200,
  payload: {
    code: 'success',
    en: 'Success',
    id: 'Success',
    text: 'Success',
  },
};
