// Makes the two keys that web-push notifications need. Run:  node scripts/gen-vapid.mjs
// PUBLIC key  -> public/dashboard/config.js (vapidPublicKey)   |   PRIVATE key -> Supabase secret VAPID_PRIVATE_KEY (never in the repo)
import { generateKeyPairSync } from 'node:crypto';
const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
const pub = publicKey.export({ format: 'jwk' }), prv = privateKey.export({ format: 'jwk' });
const b64u = (b) => Buffer.from(b).toString('base64url');
const raw = Buffer.concat([Buffer.from([4]), Buffer.from(pub.x, 'base64url'), Buffer.from(pub.y, 'base64url')]);
console.log('VAPID_PUBLIC_KEY=' + b64u(raw));
console.log('VAPID_PRIVATE_KEY=' + prv.d);
console.log('\nKeep the private key secret. Do not commit it or paste it in chat.');
