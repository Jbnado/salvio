import { realSeekerDeps } from '../src/seeker';
const owner = process.argv[2];
const d = realSeekerDeps({ MAINNET_RPC_URL: 'https://api.mainnet-beta.solana.com' } as never);
console.log(owner, { genesis: await d.hasGenesis(owner), skr: await d.skrBalance(owner) });
