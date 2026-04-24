import { createClient } from "redis";
import { env } from "./env";
import { logger } from "./logger";

export const redisClient = createClient({ url: env.REDIS_URL });

redisClient.on("error", (error) => {
  logger.error("Redis error", { error });
});
