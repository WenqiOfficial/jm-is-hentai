import hmacSha256 from 'crypto-js/hmac-sha256.js';

export default function assert(condition, message) {
  if (!condition) throw new Error(message);
}

export function createHmac(algorithm, key) {
  assert(algorithm === 'sha256', 'Unsupported hash');
  return {
    update: text => ({
      digest: () => ({ toString: () => hmacSha256(text, key).toString() }),
    }),
  };
}
