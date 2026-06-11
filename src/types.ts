export interface SmartIdOptions {
    hostname: string;
    apiPath: string;
    relyingPartyUUID: string;
    relyingPartyName: string;
    replyingPartyName?: string; // For backward compatibility
    authorizeToken?: string;
    issuers: Issuer[];
    loggerLevel?: string;
}

export interface Issuer {
    C?: string;
    O?: string;
    OID?: string;
    CN: string;
    E?: string;
    [key: string]: string | undefined;
}

export interface AuthenticationInitResponse {
    sessionID: string;
    sessionToken: string;
    sessionSecret: string;
}

export interface AuthenticationResponse {
    sessionId: string;
    challengeID: string;
    sessionHash: string;
    sessionToken?: string;  // For Device Link flow
    sessionSecret?: string; // For Device Link flow
}

export interface DeviceLinkParams {
    sessionId: string;
    sessionToken: string;
    sessionSecret: string;
}

export interface SessionStatusResponse {
    state: 'RUNNING' | 'COMPLETE';
    result: {
        endResult: 'OK' | 'USER_REFUSED' | 'TIMEOUT' | 'QUARANTINE_FULL' | 'USER_SELECTED_WRONG_VC' | 'DOCUMENT_UNUSABLE';
        documentNumber: string;
    };
    signature: {
        value: string;
        algorithm: string;
    };
    cert: {
        value: string;
        certificateLevel: string;
    };
    personalInfo?: PersonalInfo;
    [key: string]: any;
}

export interface PersonalInfo {
    firstName: string;
    lastName: string;
    pid: string;
    country: string;
}

export interface SignatureResponse {
    sessionId: string;
    challengeID: string;
    sessionHash: string;
}
