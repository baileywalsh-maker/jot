// Prints a fresh VAPID key pair: line 1 = public (raw, base64url), line 2 = private JWK (JSON)
const k = await crypto.subtle.generateKey({name:'ECDSA', namedCurve:'P-256'}, true, ['sign','verify']);
const raw = new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey));
const jwk = await crypto.subtle.exportKey('jwk', k.privateKey);
const b64u = b => Buffer.from(b).toString('base64').replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
console.log(b64u(raw)); console.log(JSON.stringify({kty:jwk.kty, crv:jwk.crv, x:jwk.x, y:jwk.y, d:jwk.d}));
