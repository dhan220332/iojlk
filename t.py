from curl_cffi import requests
from eth_account import Account
from eth_account.messages import encode_defunct
import secrets
from datetime import datetime, timezone

from torch import addr

# ==========================================
# HEADERS (TETAP SAMA SESUAI PUNYAMU)
# ==========================================
HEADERS = {
    "User-Agent": "Mozilla/5.0 (Linux; Android 9; SM-G960N Build/PQ3A.190705.09121607; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/124.0.6367.82 Mobile Safari/537.36",
    "Accept": "application/json",
    "Accept-Encoding": "gzip, deflate, br, zstd",
    "Content-Type": "application/json",
    "sec-ch-ua": '"Chromium";v="124", "Android WebView";v="124", "Not-A.Brand";v="99"',
    "privy-ca-id": "0d2ade3f-0356-43d7-b2de-6cdba9d90d67",
    "privy-client": "react-auth:2.25.0",
    "sec-ch-ua-mobile": "?1",
    "privy-app-id": "cm2tj674t004hp714qtb6f0zr",
    "sec-ch-ua-platform": '"Android"',
    "origin": "https://baseapp.clashofcoins.com",
    "x-requested-with": "org.toshi",
    "sec-fetch-site": "same-site",
    "sec-fetch-mode": "cors",
    "sec-fetch-dest": "empty",
    "referer": "https://baseapp.clashofcoins.com/",
    "accept-language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
    "priority": "u=1, i",
    "Cookie": "__cf_bm=ISI_COOKIE_KAMU; _cfuvid=ISI_COOKIE_KAMU",
}


# ==========================================
# FUNCTION 1 — INIT (Generate + Get Nonce)
# ==========================================
def siwe_init_auto():
    private_key = "0x" + secrets.token_hex(32)
    account = Account.from_key(private_key)
    address = account.address

    url = "https://privy.clashofcoins.com/api/v1/siwe/init"

    payload = {"address": address}

    response = requests.post(
        url, json=payload, headers=HEADERS, impersonate="chrome124"
    )

    data = response.json()

    return {
        "private_key": private_key,
        "address": address,
        "nonce": data.get("nonce"),
        "expires_at": data.get("expires_at"),
    }


# ==========================================
# FUNCTION 2 — AUTHENTICATE
# ==========================================
def siwe_authenticate(private_key, address, nonce):

    issued_at = datetime.now(timezone.utc).isoformat()

    message = f"baseapp.clashofcoins.com wants you to sign in with your Ethereum account:\n{address}\n\nBy signing, you are proving you own this wallet and logging in. This does not initiate a transaction or cost any fees.\n\nURI: https://baseapp.clashofcoins.com\nVersion: 1\nChain ID: 8453\nNonce: {nonce}\nIssued At: 2026-02-20T20:32:27.341Z\nResources:\n- https://privy.io"

    # Sign message
    encoded_msg = encode_defunct(text=message)
    signed_message = Account.sign_message(encoded_msg, private_key)
    signature = signed_message.signature.hex()

    url = "https://privy.clashofcoins.com/api/v1/siwe/authenticate"

    payload = {
        "message": message,
        "signature": signature,
        "chainId": "eip155:8453",
        "walletClientType": "base_account",
        "connectorType": "base_account",
        "mode": "login-or-sign-up",
    }

    response = requests.post(
        url, json=payload, headers=HEADERS, impersonate="chrome124"
    )

    return response.status_code, response.text


# ==========================================
# RUN FLOW
# ==========================================
init_data = siwe_init_auto()

print("Address:", init_data["address"])
print("Private Key:", init_data["private_key"])
print("Nonce:", init_data["nonce"])

status, auth_response = siwe_authenticate(
    init_data["private_key"], init_data["address"], init_data["nonce"]
)

print("Auth Status:", status)
print("Auth Response:", auth_response)
