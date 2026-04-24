import { Server } from "socket.io";
import { prisma } from "./config/prisma";
import { redisClient } from "./config/redis";
import { verifyAccessToken } from "./utils/jwt";

export const registerSocketHandlers = (io: Server) => {
  io.use((socket, next) => {
    const token = socket.handshake.auth.token as string | undefined;
    if (!token) return next(new Error("Unauthorized"));
    try {
      const payload = verifyAccessToken(token);
      socket.data.user = payload;
      return next();
    } catch {
      return next(new Error("Unauthorized"));
    }
  });

  io.on("connection", async (socket) => {
    const userId = socket.data.user.userId as string;
    await prisma.user.update({ where: { id: userId }, data: { isOnline: true, lastSeenAt: new Date() } });
    await redisClient.set(`presence:${userId}`, "online");
    io.emit("presence:update", { userId, status: "online" });

    socket.on("conversation:join", (conversationId: string) => {
      socket.join(conversationId);
    });

    socket.on("message:send", async (payload: { conversationId: string; content: string }) => {
      const message = await prisma.message.create({
        data: {
          conversationId: payload.conversationId,
          content: payload.content,
          senderId: userId
        },
        include: { sender: true }
      });
      io.to(payload.conversationId).emit("message:new", message);
    });

    socket.on("typing:start", (payload: { conversationId: string }) => {
      socket.to(payload.conversationId).emit("typing:update", { userId, isTyping: true });
    });

    socket.on("typing:stop", (payload: { conversationId: string }) => {
      socket.to(payload.conversationId).emit("typing:update", { userId, isTyping: false });
    });

    socket.on("message:read", async (payload: { messageId: string; conversationId: string }) => {
      await prisma.messageReadReceipt.upsert({
        where: { messageId_userId: { messageId: payload.messageId, userId } },
        update: { readAt: new Date() },
        create: { messageId: payload.messageId, userId }
      });
      io.to(payload.conversationId).emit("message:read", { messageId: payload.messageId, userId });
    });

    socket.on("disconnect", async () => {
      await prisma.user.update({ where: { id: userId }, data: { isOnline: false, lastSeenAt: new Date() } });
      await redisClient.set(`presence:${userId}`, "offline");
      io.emit("presence:update", { userId, status: "offline" });
    });
  });
};
