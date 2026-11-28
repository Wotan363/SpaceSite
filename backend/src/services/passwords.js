const { randomBytes, scrypt, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');

const scryptAsync = promisify(scrypt);
const KEY_LENGTH = 64;
const COST = 16384;
const BLOCK_SIZE = 8;
const PARALLELIZATION = 1;

async function hashPassword(password) {
    const salt = randomBytes(16);
    const derivedKey = await scryptAsync(password, salt, KEY_LENGTH, {
        N: COST, r: BLOCK_SIZE, p: PARALLELIZATION, maxmem: 64 * 1024 * 1024
    });
    return ['scrypt', COST, BLOCK_SIZE, PARALLELIZATION, salt.toString('hex'), derivedKey.toString('hex')].join('$');
}

async function verifyPassword(password, storedHash) {
    if (typeof storedHash !== 'string') return false;
    const [algorithm, costText, blockText, parallelText, saltHex, keyHex, ...extra] = storedHash.split('$');
    const cost = Number(costText);
    const blockSize = Number(blockText);
    const parallelization = Number(parallelText);
    if (algorithm !== 'scrypt' || extra.length || !Number.isInteger(cost) || cost < 2 || cost > 32768 ||
        !Number.isInteger(blockSize) || blockSize < 1 || blockSize > 16 ||
        !Number.isInteger(parallelization) || parallelization < 1 || parallelization > 4 ||
        !/^[a-f\d]{32}$/i.test(saltHex || '') || !/^[a-f\d]{128}$/i.test(keyHex || '')) return false;

    const expected = Buffer.from(keyHex, 'hex');
    const actual = await scryptAsync(password, Buffer.from(saltHex, 'hex'), expected.length, {
        N: cost, r: blockSize, p: parallelization, maxmem: 64 * 1024 * 1024
    });
    return timingSafeEqual(expected, actual);
}

module.exports = { hashPassword, verifyPassword };
