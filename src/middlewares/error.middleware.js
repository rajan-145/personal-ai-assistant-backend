import loggerService from "../services/logger.service.js";

const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;

  const responseTime = Date.now() - (req.startTime || Date.now());
  loggerService.error(req, err, statusCode, responseTime);

  return res.status(statusCode).json({
    success: false,
    statusCode,
    message: err.message || "Internal Server Error",
  });
};

export default errorHandler;
