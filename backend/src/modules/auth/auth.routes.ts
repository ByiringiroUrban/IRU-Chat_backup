import { Router } from "express";
import { StatusCodes } from "http-status-codes";
import { prisma } from "../../config/prisma";
import { comparePassword, hashPassword } from "../../utils/crypto";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../../utils/jwt";
import { validateBody } from "../../middleware/validate.middleware";
import { loginSchema, refreshSchema, registerSchema } from "./auth.validation";

export const authRouter = Router();

authRouter.post("/register", validateBody(registerSchema), async (req, res) => {
  const existing = await prisma.user.findFirst({
    where: { OR: [{ email: req.body.email }, { username: req.body.username }] }
  });
  if (existing) {
    return res.status(StatusCodes.CONFLICT).json({ message: "User already exists" });
  }

  const user = await prisma.user.create({
    data: {
      email: req.body.email,
      username: req.body.username,
      fullName: req.body.fullName,
      passwordHash: await hashPassword(req.body.password)
    }
  });

  const payload = { userId: user.id, role: user.role };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  await prisma.session.create({
    data: {
      userId: user.id,
      refreshToken,
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"] ?? null
    }
  });

  return res.status(StatusCodes.CREATED).json({ accessToken, refreshToken, user });
});

authRouter.post("/login", validateBody(loginSchema), async (req, res) => {
  const user = await prisma.user.findUnique({ where: { email: req.body.email } });
  if (!user) {
    return res.status(StatusCodes.UNAUTHORIZED).json({ message: "Invalid credentials" });
  }

  const isValid = await comparePassword(req.body.password, user.passwordHash);
  if (!isValid) {
    return res.status(StatusCodes.UNAUTHORIZED).json({ message: "Invalid credentials" });
  }

  const payload = { userId: user.id, role: user.role };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  await prisma.session.create({
    data: {
      userId: user.id,
      refreshToken,
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"] ?? null
    }
  });

  return res.json({ accessToken, refreshToken, user });
});

authRouter.post("/refresh", validateBody(refreshSchema), async (req, res) => {
  try {
    const payload = verifyRefreshToken(req.body.refreshToken);
    const session = await prisma.session.findUnique({ where: { refreshToken: req.body.refreshToken } });
    if (!session || session.expiresAt < new Date()) {
      return res.status(StatusCodes.UNAUTHORIZED).json({ message: "Invalid refresh token" });
    }
    const accessToken = signAccessToken(payload);
    return res.json({ accessToken });
  } catch {
    return res.status(StatusCodes.UNAUTHORIZED).json({ message: "Invalid refresh token" });
  }
});
