import { File, Directory, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import Constants from 'expo-constants';

// __DEV__ is a global variable in React Native
declare const __DEV__: boolean;

const IS_DEBUG = Constants.expoConfig?.name?.includes('debug') || __DEV__;
const LOG_DIR_NAME = 'logs';
const LOG_FILE_NAME = 'app.log';
const MAX_LOG_SIZE = 5 * 1024 * 1024; // 5MB

let logDir: Directory;
let logFile: File;

let isInitialized = false;

/**
 * Initialize the logger - creates log directory if it doesn't exist
 */
function initLogger(): void {
  if (isInitialized || !IS_DEBUG) return;

  try {
    logDir = new Directory(Paths.document, LOG_DIR_NAME);
    if (!logDir.exists) {
      logDir.create();
    }
    logFile = new File(logDir, LOG_FILE_NAME);
    isInitialized = true;
  } catch (error) {
    console.error('Failed to initialize logger:', error);
  }
}

/**
 * Rotate log file if it exceeds MAX_LOG_SIZE
 */
function rotateLogIfNeeded(): void {
  try {
    if (logFile.exists && logFile.size !== null && logFile.size > MAX_LOG_SIZE) {
      // Move current log to backup
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupFile = new File(logDir, `app_${timestamp}.log`);
      logFile.move(backupFile);
      // Recreate the log file
      logFile = new File(logDir, LOG_FILE_NAME);
    }
  } catch (error) {
    console.error('Failed to rotate log:', error);
  }
}

/**
 * Write a log entry to the file
 * Note: Fire-and-forget async operation to avoid blocking
 */
function writeLog(level: string, message: string, ...args: any[]): void {
  if (!IS_DEBUG) return;

  initLogger();

  // Fire-and-forget async operation
  (async () => {
    try {
      rotateLogIfNeeded();

      const timestamp = new Date().toISOString();
      const argsString = args.length > 0 ? ' ' + JSON.stringify(args, null, 2) : '';
      const logEntry = `[${timestamp}] [${level}] ${message}${argsString}\n`;

      // Read existing content, append new entry, and write back
      let existingContent = '';
      if (logFile.exists) {
        existingContent = await logFile.text();
      }
      await logFile.write(existingContent + logEntry);
    } catch (error) {
      console.error('Failed to write log:', error);
    }
  })();
}

/**
 * Logger utility that writes to both console and file (in debug mode)
 */
export const logger = {
  log: (message: string, ...args: any[]) => {
    console.log(message, ...args);
    writeLog('LOG', message, ...args);
  },
  info: (message: string, ...args: any[]) => {
    console.info(message, ...args);
    writeLog('INFO', message, ...args);
  },
  warn: (message: string, ...args: any[]) => {
    console.warn(message, ...args);
    writeLog('WARN', message, ...args);
  },
  error: (message: string, ...args: any[]) => {
    console.error(message, ...args);
    writeLog('ERROR', message, ...args);
  },
  debug: (message: string, ...args: any[]) => {
    console.debug(message, ...args);
    writeLog('DEBUG', message, ...args);
  },
};

/**
 * Get the current log file path
 */
export function getLogFilePath(): string {
  if (!logFile) {
    return `${Paths.document}/${LOG_DIR_NAME}/${LOG_FILE_NAME}`;
  }
  return logFile.uri;
}

/**
 * Get all log files in the logs directory
 */
export function getLogFiles(): string[] {
  try {
    initLogger();
    if (!logDir.exists) {
      return [];
    }
    const items = logDir.list();
    return items
      .filter((item): item is File => item instanceof File && item.name.endsWith('.log'))
      .map(file => file.name);
  } catch (error) {
    console.error('Failed to get log files:', error);
    return [];
  }
}

/**
 * Read the contents of the current log file
 */
export async function readLogFile(): Promise<string> {
  try {
    initLogger();
    if (!logFile.exists) {
      return 'No logs found';
    }
    return await logFile.text();
  } catch (error) {
    console.error('Failed to read log file:', error);
    return 'Failed to read logs';
  }
}

/**
 * Share/export the log file
 * This allows you to send the log file via email, save to files, etc.
 */
export async function shareLogFile(): Promise<void> {
  try {
    initLogger();
    if (!logFile.exists) {
      throw new Error('No log file found');
    }

    const isAvailable = await Sharing.isAvailableAsync();
    if (!isAvailable) {
      throw new Error('Sharing is not available on this device');
    }

    await Sharing.shareAsync(logFile.uri, {
      mimeType: 'text/plain',
      dialogTitle: 'Share App Logs',
      UTI: 'public.plain-text',
    });
  } catch (error) {
    console.error('Failed to share log file:', error);
    throw error;
  }
}

/**
 * Clear all log files
 */
export function clearLogs(): void {
  try {
    initLogger();
    const files = getLogFiles();
    for (const fileName of files) {
      const file = new File(logDir, fileName);
      file.delete();
    }
  } catch (error) {
    console.error('Failed to clear logs:', error);
    throw error;
  }
}

/**
 * Get log file info (path for adb access)
 * On Android: adb pull /data/data/com.anonymous.mobile.debug/files/logs/app.log
 * On Android (alternative): adb exec-out run-as com.anonymous.mobile.debug cat files/logs/app.log
 */
export function getLogFileInfo(): {
  path: string;
  adbCommand: string;
  directory: string;
} {
  const packageName = Constants.expoConfig?.android?.package || 'com.anonymous.mobile.debug';
  const logFilePath = `${Paths.document}/${LOG_DIR_NAME}/${LOG_FILE_NAME}`;
  const logDirPath = `${Paths.document}/${LOG_DIR_NAME}`;

  return {
    path: logFilePath,
    directory: logDirPath,
    adbCommand: `adb exec-out run-as ${packageName} cat files/${LOG_DIR_NAME}/${LOG_FILE_NAME}`,
  };
}
