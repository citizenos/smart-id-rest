export class SmartIdError extends Error {
    public code?: string | number;
    constructor(message: string, code?: string | number) {
        super(message);
        this.name = "SmartIdError";
        this.code = code;
    }
}

export class ValidationError extends SmartIdError {
    constructor(message: string) {
        super(message);
        this.name = "ValidationError";
    }
}
