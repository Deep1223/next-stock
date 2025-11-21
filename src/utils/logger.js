// src/utils/logger.js
// Simple logging utility for debugging

export const logger = {
  info: (message, data = null) => {
    console.log(`[INFO] ${message}`, data || '');
  },
  
  error: (message, error = null) => {
    console.error(`[ERROR] ${message}`, error || '');
  },
  
  warn: (message, data = null) => {
    console.warn(`[WARN] ${message}`, data || '');
  },
  
  debug: (message, data = null) => {
    if (process.env.DEBUG === 'true') {
      console.debug(`[DEBUG] ${message}`, data || '');
    }
  }
};

export default logger;
