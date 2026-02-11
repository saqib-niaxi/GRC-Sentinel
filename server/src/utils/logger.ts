import { config } from '../config/env.js';

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const colors = {
  debug: '\x1b[36m', // cyan
  info: '\x1b[32m',  // green
  warn: '\x1b[33m',  // yellow
  error: '\x1b[31m', // red
  reset: '\x1b[0m',
};

function formatMessage(level: LogLevel, message: string, ...args: unknown[]): string {
  const timestamp = new Date().toISOString();
  const color = colors[level];
  const reset = colors.reset;
  const levelStr = level.toUpperCase().padEnd(5);

  let formattedArgs = '';
  if (args.length > 0) {
    formattedArgs = args.map(arg => {
      if (arg instanceof Error) {
        return `\n${arg.stack || arg.message}`;
      }
      if (typeof arg === 'object') {
        return `\n${JSON.stringify(arg, null, 2)}`;
      }
      return String(arg);
    }).join(' ');
  }

  return `${color}[${timestamp}] [${levelStr}]${reset} ${message}${formattedArgs}`;
}

export const logger = {
  debug(message: string, ...args: unknown[]): void {
    if (config.nodeEnv === 'development') {
      console.log(formatMessage('debug', message, ...args));
    }
  },

  info(message: string, ...args: unknown[]): void {
    console.log(formatMessage('info', message, ...args));
  },

  warn(message: string, ...args: unknown[]): void {
    console.warn(formatMessage('warn', message, ...args));
  },

  error(message: string, ...args: unknown[]): void {
    console.error(formatMessage('error', message, ...args));
  },
};
