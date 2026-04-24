import { ContactStatus } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../config/prisma";
import { requireAuth } from "../../middleware/auth.middleware";
import { validateBody } from "../../middleware/validate.middleware";

const sendRequestSchema = z.object({
  userId: z.string().uuid()
});

const updateRequestSchema = z.object({
  contactId: z.string().uuid(),
  action: z.enum(["accept", "block"])
});

export const contactsRouter = Router();
contactsRouter.use(requireAuth);

contactsRouter.get("/", async (req, res) => {
  const contacts = await prisma.contact.findMany({
    where: {
      OR: [{ requesterId: req.user!.userId }, { receiverId: req.user!.userId }]
    },
    include: { requester: true, receiver: true }
  });
  return res.json(contacts);
});

contactsRouter.post("/request", validateBody(sendRequestSchema), async (req, res) => {
  const contact = await prisma.contact.create({
    data: {
      requesterId: req.user!.userId,
      receiverId: req.body.userId
    }
  });
  return res.status(201).json(contact);
});

contactsRouter.patch("/request", validateBody(updateRequestSchema), async (req, res) => {
  const status = req.body.action === "accept" ? ContactStatus.ACCEPTED : ContactStatus.BLOCKED;
  const contact = await prisma.contact.update({
    where: { id: req.body.contactId },
    data: { status }
  });
  return res.json(contact);
});
