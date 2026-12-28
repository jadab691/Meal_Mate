import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { authenticate } from "./middleware/authenticate.js";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { recordRouter } from "./modules/records/record.routes.js";
import { utilityRouter } from "./modules/utility/utility.routes.js";

export const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use(
  cors({
    origin: env.CORS_ORIGIN.split(",").map((origin) => origin.trim()),
    credentials: true,
  }),
);
app.use(express.json({ limit: "1mb" }));
app.use((request, response, next) => {
  const startedAt = Date.now();
  response.on("finish", () => {
    logger.info(
      {
        method: request.method,
        path: request.path,
        statusCode: response.statusCode,
        durationMs: Date.now() - startedAt,
      },
      "HTTP request",
    );
  });
  next();
});

app.get("/health", (_request, response) => {
  response.json({ status: "ok", service: "meal-mate-api" });
});

const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

app.use("/api/v1/auth", authRateLimit, authRouter);
app.use("/api/v1", authenticate, recordRouter, utilityRouter);
app.use(notFoundHandler);
app.use(errorHandler);
