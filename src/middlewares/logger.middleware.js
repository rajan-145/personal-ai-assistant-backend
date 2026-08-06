import loggerService from "../services/logger.service.js";

const loggerMiddleware = (req, res, next) => {
  req.startTime = Date.now();

  res.on("finish", () => {
    if (res.statusCode < 400) {
      const responseTime = Date.now() - req.startTime;

      loggerService.success(req, res.statusCode, responseTime);
    }
  });

  next();
};

export default loggerMiddleware;
