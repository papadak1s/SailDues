// Password hashing with PBKDF2-HMAC-SHA256 (the standard "slow" hash for passwords).
// A plain SHA-256 can be tried billions of times per second if a backup file leaks;
// PBKDF2 repeats the hash many times, so every guess costs much more.
// expo-crypto has no PBKDF2, so it is implemented here in plain TypeScript (tested against Node's crypto).

export const PBKDF2_ITERATIONS = 30_000;
const PREFIX = 'pbkdf2';

const K = new Int32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);
const H0 = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];

// Processes one 64-byte block (given as 16 words) into the 8-word state
function compress(state: Int32Array, block: Int32Array, w: Int32Array) {
  for (let i = 0; i < 16; i++) w[i] = block[i];
  for (let i = 16; i < 64; i++) {
    const a = w[i - 15];
    const b = w[i - 2];
    const s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3);
    const s1 = ((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10);
    w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
  }
  let a = state[0], b = state[1], c = state[2], d = state[3];
  let e = state[4], f = state[5], g = state[6], h = state[7];
  for (let i = 0; i < 64; i++) {
    const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
    const t1 = (h + S1 + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
    const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
    const t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
    h = g; g = f; f = e; e = (d + t1) | 0;
    d = c; c = b; b = a; a = (t1 + t2) | 0;
  }
  state[0] = (state[0] + a) | 0; state[1] = (state[1] + b) | 0;
  state[2] = (state[2] + c) | 0; state[3] = (state[3] + d) | 0;
  state[4] = (state[4] + e) | 0; state[5] = (state[5] + f) | 0;
  state[6] = (state[6] + g) | 0; state[7] = (state[7] + h) | 0;
}

// Full SHA-256 of bytes, starting from a given state and an already-hashed prefix length
function sha256From(state: Int32Array, prefixBytes: number, data: Uint8Array): Int32Array {
  const s = Int32Array.from(state);
  const total = prefixBytes + data.length;
  const padded = new Uint8Array(Math.ceil((data.length + 9) / 64) * 64);
  padded.set(data);
  padded[data.length] = 0x80;
  const bits = total * 8;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 8, Math.floor(bits / 2 ** 32));
  view.setUint32(padded.length - 4, bits >>> 0);
  const block = new Int32Array(16);
  const w = new Int32Array(64);
  for (let off = 0; off < padded.length; off += 64) {
    for (let i = 0; i < 16; i++) block[i] = view.getInt32(off + i * 4);
    compress(s, block, w);
  }
  return s;
}

function wordsToBytes(words: Int32Array): Uint8Array {
  const out = new Uint8Array(words.length * 4);
  const view = new DataView(out.buffer);
  words.forEach((v, i) => view.setInt32(i * 4, v));
  return out;
}

const utf8 = (s: string) => new TextEncoder().encode(s);
const toHex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');

export function sha256Hex(text: string): string {
  return toHex(wordsToBytes(sha256From(Int32Array.from(H0), 0, utf8(text))));
}

// PBKDF2-HMAC-SHA256 with a 32-byte result
export function pbkdf2Sha256(password: string, salt: string, iterations: number): Uint8Array {
  let key: Uint8Array = utf8(password);
  if (key.length > 64) key = wordsToBytes(sha256From(Int32Array.from(H0), 0, key));
  const ipad = new Uint8Array(64).fill(0x36);
  const opad = new Uint8Array(64).fill(0x5c);
  key.forEach((b, i) => {
    ipad[i] ^= b;
    opad[i] ^= b;
  });
  // The state after hashing the 64-byte pads is the same every time: compute it once
  const innerState = sha256Prefix(ipad);
  const outerState = sha256Prefix(opad);
  const hmac = (msg: Uint8Array) => {
    const inner = wordsToBytes(sha256From(innerState, 64, msg));
    return sha256From(outerState, 64, inner);
  };

  const saltBytes = utf8(salt);
  const first = new Uint8Array(saltBytes.length + 4);
  first.set(saltBytes);
  first[first.length - 1] = 1; // block number 1 (we need only 32 bytes = one block)

  let u = hmac(first);
  const result = Int32Array.from(u);
  for (let i = 1; i < iterations; i++) {
    u = hmac(wordsToBytes(u));
    for (let j = 0; j < 8; j++) result[j] ^= u[j];
  }
  return wordsToBytes(result);
}

function sha256Prefix(block64: Uint8Array): Int32Array {
  const s = Int32Array.from(H0);
  const view = new DataView(block64.buffer, block64.byteOffset, 64);
  const block = new Int32Array(16);
  for (let i = 0; i < 16; i++) block[i] = view.getInt32(i * 4);
  compress(s, block, new Int32Array(64));
  return s;
}

// Stored format: "pbkdf2$30000$<hex>"
export function hashPassword(password: string, salt: string, iterations = PBKDF2_ITERATIONS): string {
  return `${PREFIX}$${iterations}$${toHex(pbkdf2Sha256(password, salt, iterations))}`;
}

// Checks a password against a stored hash. Also accepts the old format (plain SHA-256 of
// "salt:password"); `needsUpgrade` then tells the caller to save it again in the new format.
export function checkPassword(password: string, salt: string, stored: string): { ok: boolean; needsUpgrade: boolean } {
  const parts = stored.split('$');
  if (parts.length === 3 && parts[0] === PREFIX) {
    const iterations = Number(parts[1]);
    const ok = hashPassword(password, salt, iterations) === stored;
    return { ok, needsUpgrade: ok && iterations < PBKDF2_ITERATIONS };
  }
  const ok = sha256Hex(`${salt}:${password}`) === stored;
  return { ok, needsUpgrade: ok };
}
