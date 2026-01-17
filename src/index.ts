import { Hono } from "hono";
import { deleteCookie, setCookie } from "hono/cookie";
import { connect } from "./db/db";
import { signupValidator } from "./schemas/signup-schema";
import { generateToken } from "./utils/jwt";
import { csrf } from "hono/csrf"
import { jwt } from "hono/jwt"

const app = new Hono();

app
	.use("/api/*", async (c, next) => {
		if (c.req.path === "/api/logout") {
			return next();
		}
		return csrf()(c, next);
	})
	.use("/api/auth/*", jwt({
		secret: process.env.JWT_SECRET!,
		cookie: "auth-token",
		alg: "HS256"
	}))
	.get("/", (c) => {
		connect();
		return c.text("Hello Hono!");
	})
	.post("/api/signup", signupValidator, async (c) => {
		const storage = connect();
		const { email, password } = c.req.valid("json");
		try {
			const created = await storage.insertUser(email, password);
			const token = await generateToken(created.id);
			setCookie(c, "auth-token", token, {
				httpOnly: true,
				maxAge: 60 * 60,
				path: "/",
				sameSite: "strict",
				secure: process.env.NODE_ENV === "production",
			});
			return c.json({
				message: "User created successfully",
				user: {
					id: created.id,
					email: created.email,
				},
			});
		} catch (error) {
			if (
				error instanceof Error &&
				error.message.includes("Failed to insert user")
			) {
				return c.json({ errors: ["User already exists"] }, 409);
			} else if (
				(error as Error).message === "Invalid email address" ||
				(error as Error).message ===
				"Password must be at least 8 characters long"
			) {
				return c.json({ errors: [(error as Error).message] }, 400);
			}
			console.error("signup error:", error);
			return c.json({ errors: ["Internal server error"] }, 500);
		}
	})
	.post("/api/login", signupValidator, async (c) => {
		const storage = connect();
		const { email, password } = c.req.valid("json");
		try {
			const user = await storage.getUserByEmail(email);
			if (!user || !(await Bun.password.verify(password, user.password_hash))) {
				return c.json({ errors: ["Invalid email or password"] }, 401);
			}
			const token = await generateToken(user.id);
			setCookie(c, "auth-token", token, {
				httpOnly: true,
				maxAge: 60 * 60,
				path: "/",
				sameSite: "strict",
				secure: process.env.NODE_ENV === "production",
			});
			return c.json({
				message: "Login successful",
				user: {
					id: user.id,
					email: user.email,
				},
			});
		} catch (error) {
			console.error("login error:", error);
			return c.json({ errors: ["Internal server error"] }, 500);
		}
	})
	.post("/api/logout", async (c) => {
		try {
			deleteCookie(c, "auth-token", {
				path: "/",
				sameSite: "strict",
				secure: process.env.NODE_ENV === "production",
			});
			return c.json(
				{
					success: true,
					message: "Successfully logged out",
				},
				200,
			);
		} catch (error) {
			console.error("logout error:", error);
			return c.json(
				{
					errors: ["Internal server error"],
				},
				500,
			);
		}
	})
	.get("/api/auth/me", async (c) => {
		const storage = connect();
		const payload = c.get("jwtPayload")
		try {
			const user = await storage.getUserByID(payload.sub)
			if (!user) {
				return c.json({ errors: ["User not found"] }, 404);
			}
			return c.json({
				message: "User found",
				user: {
					id: user.id,
					email: user.email,
				},
			});
		} catch (error) {
			console.error("auth/me error:", error);
			return c.json({ errors: ["Internal server error"] }, 500);
		}
	})

export default app;
