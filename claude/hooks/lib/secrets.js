'use strict';
// Names of files that usually hold secrets.

const EXAMPLE = /\.(example|sample|template|dist|defaults|test)$/;
const SECRET = [/^\.env(\..+)?$/, /^\.dev\.vars(\..+)?$/, /\.(pfx|p12|key)$/, /^id_(rsa|dsa|ecdsa|ed25519)$/, /^\.credentials\.json$/];

function isSecret(file) {
  // A glob counts as the names it obviously covers: .env* as .env, *.key as x.key.
  const name = file
    .split(/[\\/]/)
    .pop()
    .toLowerCase()
    .replace(/^\*(?=\.)/, 'x')
    .replace(/\*/g, '')
    .replace(/\.$/, '');
  return !EXAMPLE.test(name) && SECRET.some((pattern) => pattern.test(name));
}

module.exports = { isSecret };
