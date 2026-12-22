import fs from 'fs';
import path from 'path';
const logFile = path.join(process.cwd(), 'server.log');
const writeToFile = (msg) => {
    try {
        fs.appendFileSync(logFile, `${msg}\n`);
    }
    catch (e) {
        // console.error('Error writing to log file', e);
    }
};
export const logger = {
    info: (message, data) => {
        const formatted = `[INFO] ${new Date().toISOString()} - ${message} ${data ? JSON.stringify(data) : ''}`;
        console.log(formatted);
        writeToFile(formatted);
    },
    error: (message, error) => {
        const formatted = `[ERROR] ${new Date().toISOString()} - ${message} ${error ? (error.stack || JSON.stringify(error)) : ''}`;
        console.error(formatted);
        writeToFile(formatted);
    },
    warn: (message, data) => {
        const formatted = `[WARN] ${new Date().toISOString()} - ${message} ${data ? JSON.stringify(data) : ''}`;
        console.warn(formatted);
        writeToFile(formatted);
    },
    debug: (message, data) => {
        if (process.env.NODE_ENV === 'development') {
            const formatted = `[DEBUG] ${new Date().toISOString()} - ${message} ${data ? JSON.stringify(data) : ''}`;
            console.log(formatted);
            writeToFile(formatted);
        }
    },
};
//# sourceMappingURL=logger.js.map