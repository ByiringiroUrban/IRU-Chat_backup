import { ConversationType } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../config/prisma";
import { requireAuth } from "../../middleware/auth.middleware";
import { validateBody } from "../../middleware/validate.middleware";

const createConversationSchema = z.object({
  type: z.enum(["DIRECT", "GROUP"]),
  participantIds: z.array(z.string().uuid()).min(1),
  title: z.string().optional()
});

const sendMessageSchema = z.object({
  conversationId: z.string().uuid(),
  content: z.string().min(1).max(2000)
});

export const chatsRouter = Router();
chatsRouter.use(requireAuth);

chatsRouter.get("/conversations", async (req, res) => {
  const list = await prisma.conversationParticipant.findMany({
    where: { userId: req.user!.userId },
    include: {
      conversation: {
        include: {
          participants: { include: { user: true } },
          messages: { take: 1, orderBy: { createdAt: "desc" } }
        }
      }
    }
  });
  return res.json(list.map((entry) => entry.conversation));
});

chatsRouter.post("/conversations", validateBody(createConversationSchema), async (req, res) => {
  const uniqueUserIds = [...new Set([req.user!.userId, ...req.body.participantIds])];
  const conversation = await prisma.conversation.create({
    data: {
      type: req.body.type as ConversationType,
      title: req.body.title,
      createdById: req.user!.userId,
      participants: {
        createMany: {
          data: uniqueUserIds.map((userId) => ({ userId }))
        }
      }
    }
  });
  return res.status(201).json(conversation);
});

chatsRouter.get("/conversations/:conversationId/messages", async (req, res) => {
  const messages = await prisma.message.findMany({
    where: { conversationId: req.params.conversationId },
    include: { sender: true, receipts: true },
    orderBy: { createdAt: "asc" },
    take: 100
  });
  return res.json(messages);
});

chatsRouter.post("/messages", validateBody(sendMessageSchema), async (req, res) => {
  const message = await prisma.message.create({
    data: {
      conversationId: req.body.conversationId,
      senderId: req.user!.userId,
      content: req.body.content
    },
    include: { sender: true }
  });
  return res.status(201).json(message);
});
