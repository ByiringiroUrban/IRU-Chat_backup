import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env";
import { authRouter } from "./modules/auth/auth.routes";
import { chatsRouter } from "./modules/chats/chats.routes";
import { contactsRouter } from "./modules/contacts/contacts.routes";
import { notificationsRouter } from "./modules/notifications/notifications.routes";
import { usersRouter } from "./modules/users/users.routes";
import { errorHandler } from "./middleware/error.middleware";

export const app = express();

app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN === "*" ? true : env.CORS_ORIGIN, credentials: true }));
app.use(express.json({ limit: "2mb" }));
app.use(morgan("dev"));

app.get("/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRouter);
app.use("/api/users", usersRouter);
app.use("/api/chats", chatsRouter);
app.use("/api/contacts", contactsRouter);
app.use("/api/notifications", notificationsRouter);
app.use(errorHandler);
