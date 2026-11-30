import crypto from 'crypto';
import encoder from 'utf8';

export const createHash = (input: string | Buffer = '', hashType: string = 'sha256'): string => {
    const inputStr = input.toString() || crypto.randomBytes(32).toString('hex');
    const hash = crypto.createHash(hashType);
    hash.update(encoder.encode(inputStr));
    return hash.digest('hex');
};

export const padLeft = (input: string, size: number, padText: string): string => {
    let result = input;
    while (result.length < size) {
        result = padText + result;
    }
    return result;
};

export const getVerificationCode = async (sessionHash: string, format: BufferEncoding = 'hex'): Promise<string> => {
    const enchash = crypto.createHash('sha256');
    enchash.update(Buffer.from(sessionHash, format));
    const buf = enchash.digest();

    const twoRightmostBytes = buf.slice(-2);
    const buffer = Buffer.from(twoRightmostBytes);
    const positiveInteger = buffer.readUInt16BE();

    const code = (positiveInteger % 10000).toString();
    return padLeft(code, 4, '0');
};

export const isEquivalent = (a: any, b: any): boolean => {
    const aProps = Object.getOwnPropertyNames(a);
    const bProps = Object.getOwnPropertyNames(b);

    if (aProps.length !== bProps.length) {
        return false;
    }

    for (let i = 0; i < aProps.length; i++) {
        const propName = aProps[i];
        if (a[propName] !== b[propName]) {
            return false;
        }
    }

    return true;
};
