'use strict';

const assert = require('chai').assert;
const crypto = require('crypto');
const { createHash, getVerificationCode } = require('../dist/utils.js');

suite('Utils', function () {
    test('createHash generates unique random hashes when input is omitted or empty', function () {
        const emptySha256 = crypto.createHash('sha256').update('').digest('hex');
        const hashes = [
            createHash(),
            createHash(),
            createHash(''),
            createHash(Buffer.alloc(0))
        ];

        for (const hash of hashes) {
            assert.match(hash, /^[0-9a-f]{64}$/);
            assert.notEqual(hash, emptySha256);
        }

        assert.equal(new Set(hashes).size, hashes.length);
    });

    test('createHash hashes explicit non-empty string and Buffer deterministically', function () {
        const expected = crypto.createHash('sha256').update('hello').digest('hex');
        assert.equal(createHash('hello'), expected);
        assert.equal(createHash(Buffer.from('hello')), expected);
    });

    test('getVerificationCode rotates across random createHash outputs', async function () {
        const codes = [];
        for (let i = 0; i < 5; i++) {
            const code = await getVerificationCode(createHash());
            assert.match(code, /^\d{4}$/);
            codes.push(code);
        }

        assert.isAbove(new Set(codes).size, 1);
    });
});
