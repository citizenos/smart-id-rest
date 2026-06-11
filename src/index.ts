import { SmartId } from './SmartId';
import { SmartIdOptions } from './types';

export * from './SmartId';
export * from './types';
export * from './errors';
export * from './utils';
export * from './validator';
export * from './constants';

/**
 * Factory function for backward compatibility
 */
export default function createSmartId(options?: SmartIdOptions): SmartId {
    return new SmartId(options);
}

// For CommonJS compatibility
module.exports = createSmartId;
Object.assign(module.exports, { SmartId, default: createSmartId });
