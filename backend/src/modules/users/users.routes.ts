import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../config/prisma";
import { requireAuth } from "../../middleware/auth.middleware";
import { validateBody } from "../../middleware/validate.middleware";

const updateProfileSchema = z.object({
  fullName: z.string().min(2).max(80).optional(),
  bio: z.string().max(300).optional(),
  avatarUrl: z.string().url().optional()
});

const updateSettingsSchema = z.object({
  darkMode: z.boolean().optional(),
  notificationsEnabled: z.boolean().optional()
});

export const usersRouter = Router();
usersRouter.use(requireAuth);

usersRouter.get("/me", async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
  return res.json(user);
});

usersRouter.patch("/me/profile", validateBody(updateProfileSchema), async (req, res) => {
  const user = await prisma.user.update({
    where: { id: req.user!.userId },
    data: req.body
  });
  return res.json(user);
});

usersRouter.patch("/me/settings", validateBody(updateSettingsSchema), async (req, res) => {
  return res.json({
    message: "Settings received",
    settings: req.body
  });
});
