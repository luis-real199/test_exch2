const crypto = require('crypto');
const axios = require('axios');
const config = require('../../config/config');
const ServerSettings = require('../models/ServerSettings');

const ALGORITHM = 'aes-256-gcm';

function encrypt(text) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv(ALGORITHM, Buffer.from(config.encryption.key, 'hex'), iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const tag = cipher.getAuthTag().toString('hex');
  return `${iv.toString('hex')}:${tag}:${encrypted}`;
}

function decrypt(encryptedText) {
  const [ivHex, tagHex, encrypted] = encryptedText.split(':');
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    Buffer.from(config.encryption.key, 'hex'),
    Buffer.from(ivHex, 'hex')
  );
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

async function generateLtcAddress(guildId) {
  const settings = await ServerSettings.findOne({ guildId });
  if (!settings) throw new Error('Server settings not found');

  const index = settings.nextAddressIndex;
  settings.nextAddressIndex = index + 1;
  await settings.save();

  const response = await axios.post(
    `https://api.blockcypher.com/v1/${config.crypto.ltcNetwork}/addrs`,
    {},
    { params: { token: config.crypto.blockcypherToken } }
  );

  return {
    address: response.data.address,
    privateKey: encrypt(response.data.private),
    publicKey: response.data.public,
    index,
  };
}

async function getLtcBalance(address) {
  const response = await axios.get(
    `https://api.blockcypher.com/v1/${config.crypto.ltcNetwork}/addrs/${address}/balance`,
    { params: { token: config.crypto.blockcypherToken } }
  );
  return {
    balanceSatoshis: response.data.balance,
    balanceLtc: response.data.balance / 1e8,
    unconfirmedSatoshis: response.data.unconfirmed_balance,
    unconfirmedLtc: response.data.unconfirmed_balance / 1e8,
  };
}

async function getLtcPrice() {
  const response = await axios.get(
    'https://api.coingecko.com/api/v3/simple/price',
    { params: { ids: 'litecoin', vs_currencies: 'usd' } }
  );
  return response.data.litecoin.usd;
}

async function getTransactionInfo(txHash) {
  const response = await axios.get(
    `https://api.blockcypher.com/v1/${config.crypto.ltcNetwork}/txs/${txHash}`,
    { params: { token: config.crypto.blockcypherToken } }
  );
  return response.data;
}

async function monitorAddress(address, callbackUrl) {
  const response = await axios.post(
    `https://api.blockcypher.com/v1/${config.crypto.ltcNetwork}/hooks`,
    {
      event: 'confirmed-tx',
      address,
      url: callbackUrl,
      confirmations: 3,
    },
    { params: { token: config.crypto.blockcypherToken } }
  );
  return response.data;
}

module.exports = {
  encrypt,
  decrypt,
  generateLtcAddress,
  getLtcBalance,
  getLtcPrice,
  getTransactionInfo,
  monitorAddress,
};
