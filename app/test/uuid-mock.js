// rpc-websockets (via @solana/web3.js) pulls ESM-only uuid@14, which jest can't require. Tests never open websockets.
let n = 0;
module.exports = { v4: () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}` };
