import axios, { AxiosInstance } from 'axios';
import crypto from 'crypto';
import forge from 'node-forge';
import { SmartIdOptions, AuthenticationResponse, SessionStatusResponse, SignatureResponse } from './types';
import { SmartIdError } from './errors';
import { createHash, getVerificationCode } from './utils';
import { prepareCert, validateCert, validateEC, validateRSA, getCertUserData } from './validator';

export class SmartId {
    private options!: SmartIdOptions;
    private client!: AxiosInstance;

    constructor(options?: SmartIdOptions) {
        if (options) {
            this.init(options);
        }
    }

    public init(options: SmartIdOptions): void {
        this.options = {
            ...options,
            relyingPartyName: options.relyingPartyName || options.replyingPartyName || ''
        };
        const baseURL = `https://${options.hostname}${options.apiPath}`;
        this.client = axios.create({
            baseURL,
            headers: {
                'Authorization': `Bearer ${options.authorizeToken}`,
                'Content-Type': 'application/json'
            }
        });
    }

    public async authenticate(pid: string, countryCode: string = 'EE'): Promise<AuthenticationResponse> {
        const sessionHash = createHash();
        const path = `/authentication/pno/${countryCode}/${pid}`;
        const hashType = 'SHA256';

        try {
            const response = await this.client.post(path, {
                relyingPartyUUID: this.options.relyingPartyUUID,
                relyingPartyName: this.options.relyingPartyName,
                hash: Buffer.from(sessionHash, 'hex').toString('base64'),
                hashType: hashType
            });

            const data = response.data;
            if (data.sessionID) {
                const verificationCode = await getVerificationCode(sessionHash);
                return {
                    sessionId: data.sessionID,
                    challengeID: verificationCode,
                    sessionHash: sessionHash,
                    sessionToken: data.sessionToken,
                    sessionSecret: data.sessionSecret
                };
            }

            throw new SmartIdError(data.message || 'Authentication failed', data.code);
        } catch (error: any) {
            if (error.response && error.response.data) {
                throw new SmartIdError(error.response.data.message || error.message, error.response.data.code);
            }
            throw error;
        }
    }

    /**
     * Simulate user interaction with a device link in the Demo environment Mock Service.
     * See: https://sk-eid.github.io/smart-id-documentation/rp-api/mock_service.html#3-device-link-flow
     */
    public async useDeviceLink(params: { sessionId: string; sessionToken: string; sessionSecret: string }): Promise<void> {
        try {
            await this.client.post('/device-link', params);
        } catch (error: any) {
            if (error.response && error.response.data) {
                throw new SmartIdError(error.response.data.message || error.message, error.response.data.code);
            }
            throw error;
        }
    }

    public async getSessionStatus(sessionId: string, timeoutMs?: number): Promise<SessionStatusResponse> {
        let path = `/session/${sessionId}`;
        if (timeoutMs) {
            path += `?timeoutMs=${timeoutMs}`;
        }

        try {
            const response = await this.client.get(path);
            return response.data;
        } catch (error: any) {
            if (error.response && error.response.data) {
                throw new SmartIdError(error.response.data.message || error.message, error.response.data.code);
            }
            throw error;
        }
    }

    public async statusAuth(sessionId: string, sessionHash: string, timeoutMs?: number): Promise<SessionStatusResponse> {
        const data = await this.getSessionStatus(sessionId, timeoutMs);

        if (data.state === 'RUNNING') {
            return data;
        }

        if (data.result && data.result.endResult === 'OK') {
            await this.validateAuthorization(data, sessionHash);
            data.personalInfo = getCertUserData(data.cert.value, 'base64');
        }

        return data;
    }

    private async validateAuthorization(authResponse: any, sessionHash: string): Promise<boolean> {
        const cert = prepareCert(authResponse.cert.value, 'base64');
        validateCert(cert, this.options.issuers);

        const parsedKey = cert.subjectPublicKeyInfo.parsedKey as any;
        if (parsedKey && parsedKey.x && parsedKey.y) {
            return validateEC(cert, sessionHash, authResponse.signature.value);
        }

        const certPem = forge.pki.certificateFromPem(`-----BEGIN CERTIFICATE-----\n${authResponse.cert.value}\n-----END CERTIFICATE-----`);
        return validateRSA(certPem, sessionHash, authResponse.signature.value);
    }

    public async getUserCertificate(pid: string, countryCode: string = 'EE'): Promise<string | any> {
        const path = `/certificatechoice/pno/${countryCode}/${pid}`;

        try {
            const response = await this.client.post(path, {
                relyingPartyUUID: this.options.relyingPartyUUID,
                relyingPartyName: this.options.relyingPartyName
            });

            const data = response.data;
            if (data.sessionID) {
                const sessionData = await this.getSessionStatus(data.sessionID);
                if (sessionData && sessionData.cert) {
                    validateCert(prepareCert(sessionData.cert.value, 'base64'), this.options.issuers);
                    return sessionData.cert.value;
                }
                return sessionData;
            }

            throw new SmartIdError(data.message || 'Certificate choice failed');
        } catch (error: any) {
            if (error.response && error.response.data) {
                throw new SmartIdError(error.response.data.message || error.message, error.response.data.code);
            }
            throw error;
        }
    }

    public async signature(pid: string, countryCode: string = 'EE', sessionHash: string): Promise<SignatureResponse> {
        const hashType = 'SHA256';
        const path = `/signature/pno/${countryCode}/${pid}`;

        try {
            const response = await this.client.post(path, {
                relyingPartyUUID: this.options.relyingPartyUUID,
                relyingPartyName: this.options.relyingPartyName,
                hash: sessionHash,
                hashType: hashType
            });

            const data = response.data;
            if (data.sessionID) {
                const verificationCode = await getVerificationCode(sessionHash, 'base64');
                return {
                    sessionId: data.sessionID,
                    challengeID: verificationCode,
                    sessionHash: sessionHash
                };
            }

            throw new SmartIdError(data.message || 'Signature request failed');
        } catch (error: any) {
            if (error.response && error.response.data) {
                throw new SmartIdError(error.response.data.message || error.message, error.response.data.code);
            }
            throw error;
        }
    }

    public async statusSign(sessionId: string, timeoutMs?: number): Promise<SessionStatusResponse> {
        const data = await this.getSessionStatus(sessionId, timeoutMs);
        if (data.state === 'COMPLETE' && data.result && data.result.endResult === 'OK') {
            validateCert(prepareCert(data.cert.value, 'base64'), this.options.issuers);
        }
        return data;
    }
}
