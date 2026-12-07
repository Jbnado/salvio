import { readFileSync } from 'node:fs'
import { faucetAddress, handleFaucet, realFaucetDeps } from '../src/faucet'
import { generateKeyPairSigner } from '@solana/kit'
import { MemoryKV, makeEnv } from '../test/helpers'
const secret = readFileSync(process.argv[2], 'utf8')
const env = makeEnv({ FAUCET_SECRET_KEY: secret, FAUCET: new MemoryKV() })
const to = (await generateKeyPairSigner()).address
console.log('faucet', faucetAddress(env), '-> to', to)
const r = await handleFaucet(env, to, realFaucetDeps(env))
console.log(r.status, JSON.stringify(r.body))
const r2 = await handleFaucet(env, to, realFaucetDeps(env))
console.log('second:', r2.status, JSON.stringify(r2.body))
