import express from "express";
import cors from "cors";
import helmet from "helmet";
import compression from "compression";
import cookieParser from "cookie-parser";
import routes from "./routes/index.js";
import loggerMiddleware from "./middlewares/logger.middleware.js";
import errorHandler from "./middlewares/error.middleware.js";

const app = express();

app.use(loggerMiddleware);

app.use(helmet());
app.use(cors());

app.use(compression());

app.use(cookieParser());

app.use(express.json());

app.use(express.urlencoded({ extended: true }));

app.use("/api", routes);

app.get("/api/v1/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Personal AI Assistant API Running 🚀",
  });
});

app.use(errorHandler);

export default app;
