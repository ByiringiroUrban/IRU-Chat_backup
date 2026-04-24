import { createServer } from "http";
import { Server } from "socket.io";
import { app } from "./app";
import { env } from "./config/env";
import { logger } from "./config/logger";
import { redisClient } from "./config/redis";
import { registerSocketHandlers } from "./socket";

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: env.CORS_ORIGIN === "*" ? true : env.CORS_ORIGIN }
});

registerSocketHandlers(io);

const bootstrap = async () => {
  if (!redisClient.isOpen) {
    await redisClient.connect();
  }

  httpServer.listen(env.PORT, () => {
    logger.info(`IRU backend running on port ${env.PORT}`);
  });
};

bootstrap().catch((error) => {
  logger.error("Failed to bootstrap server", { error });
  process.exit(1);
});
