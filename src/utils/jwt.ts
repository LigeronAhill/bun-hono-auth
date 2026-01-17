import type { UUID } from "node:crypto";
import { sign } from "hono/jwt";

export const generateToken = async (userID: UUID): Promise<string> => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not set");

  const now = Math.floor(Date.now() / 1000);
  const payload = {
    sub: userID,
    iat: now,
    exp: now + 3600,
  };
  const token = await sign(payload, secret);
  return token;
};
