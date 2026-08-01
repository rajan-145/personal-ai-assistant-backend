import dayjs from "dayjs";
import { getReasonPhrase } from "http-status-codes";

class LoggerService {
  getCurrentTime() {
    return dayjs().format("DD-MM-YYYY HH:mm:ss");
  }

  getRelativePath(stack = "") {
    if (!stack) return "Unknown";

    const lines = stack.split("\n");

    for (const line of lines) {
      const match = line.match(/src[\\/](.*):(\d+):(\d+)/);

      if (match) {
        return `${match[1].replace(/\\/g, "/")}:${match[2]}`;
      }
    }

    return "Unknown";
  }

  success(req, statusCode, responseTime) {
    console.log(
      `[${this.getCurrentTime()}] ${req.method} ${req.originalUrl} ${statusCode} ${getReasonPhrase(statusCode)} (${responseTime}ms)`,
    );
  }

  error(req, err, statusCode, responseTime) {
    console.log(
      `[${this.getCurrentTime()}] ${req.method} ${req.originalUrl} ${statusCode} ${getReasonPhrase(statusCode)} (${responseTime}ms)`,
    );

    console.log(`Message : ${err.message}`);

    console.log(`Source  : ${this.getRelativePath(err.stack)}`);
  }
}

export default new LoggerService();
