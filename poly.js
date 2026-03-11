import { ethers } from 'ethers';

async function main() {
  // 1️⃣ Provider Polygon
  const provider = new ethers.JsonRpcProvider('https://polygon-rpc.com');

  // 2️⃣ Wallet
  const wallet = new ethers.Wallet('YOUR_PRIVATE_KEY', provider);

  // 3️⃣ Kontrak target
  const contractAddress = '0x9D8c97Eb14ecEeF051029a115d6786Df82F235Dd';
  const abi = ['function transferTo(address _token, address _receiver, uint256 _amount)'];

  // 4️⃣ Buat instance kontrak
  const contract = new ethers.Contract(contractAddress, abi, wallet);

  // 5️⃣ Parameter
  const token = '0xc2132D05D31c914a87C6611C10748AEb04B58e8F'; // USDT
  const receiver = '0x7e6eb2123463ca93BD0EF64bbcDde8dB16d77c42';

  // USDT punya 6 desimal → konversi ke BigInt
  const amount = ethers.parseUnits('10.892307', 6); // = 10892307n

  console.log('Amount (raw):', amount.toString()); // 10892307

  // 6️⃣ Kirim transaksi
  const tx = await contract.transferTo(token, receiver, amount);
  console.log('Tx hash:', tx.hash);

  // 7️⃣ Tunggu konfirmasi
  const receipt = await tx.wait();
  console.log('✅ Confirmed:', receipt.transactionHash);
}

main().catch(console.error);
