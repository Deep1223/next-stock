import { CONFIG } from '../config.js';

// src/utils/validators.js
// Input validation utilities

export const validators = {
  isValidSymbol: (symbol) => {
    if (!symbol || typeof symbol !== 'string') return false;
    const trimmed = symbol.trim().toUpperCase();
    return /^[A-Z0-9.\-]{1,20}$/.test(trimmed);
  },

  isValidApiKey: (key) => {
    if (!key || typeof key !== 'string') return false;
    const trimmed = key.trim();

    // ❌ Ye:
    // if (trimmed.length <= 20) return false;

    // ✅ Ye:
    if (trimmed.length <= 10) return false;

    if (/your|replace|change|xxxx|api[_-]?key|default/i.test(trimmed)) return false;
    return true;
  },

  // Validate number
  isValidNumber: (num) => {
    return typeof num === 'number' && !isNaN(num) && isFinite(num);
  },

  // Sanitize stock symbol
  sanitizeSymbol: (symbol) => {
    return symbol.trim().toUpperCase();
  }
};

export default validators;
