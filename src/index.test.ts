import { beforeEach, describe, expect, it } from "bun:test";
import app from ".";
import {
	generateRandomEmail,
	loginRequest,
	signupRequest,
} from "./utils/test-helpers";
import { connect } from "./db/db";

beforeEach(() => {
	connect(true)
})

describe("signup endpoint", () => {
	it("should signup a user", async () => {
		const email = generateRandomEmail();
		const req = signupRequest(email, "password");
		const res = await app.fetch(req);
		expect(res.status).toBe(200);
		const json = await res.json();
		expect(json.user.email).toEqual(email);
		const cookies = res.headers.get("set-cookie");
		expect(cookies).toBeDefined();
		expect(cookies).toMatch("auth-token");
	});
	it("should return 409 if user already exists", async () => {
		const email = generateRandomEmail();
		const req = signupRequest(email, "password");
		const res = await app.fetch(req);
		expect(res.status).toBe(200);
		const req2 = signupRequest(email, "password");
		const res2 = await app.fetch(req2);
		expect(res2.status).toBe(409);
		const json = await res2.json();
		expect(json).toEqual({ errors: ["User already exists"] });
	});
	it("should return error if missing email or password", async () => {
		const email = generateRandomEmail();
		const req = signupRequest(email, "");
		const res = await app.fetch(req);
		expect(res.status).toBe(400);
		const json1 = await res.json();
		expect(json1).toEqual({
			errors: ["Password must be at least 8 characters long"],
		});
		const req2 = signupRequest("", "password");
		const res2 = await app.fetch(req2);
		const json2 = await res2.json();
		expect(json2).toEqual({ errors: ["Invalid email address"] });
		expect(res2.status).toBe(400);
	});
	it("should signup a user and convert email to lowercase", async () => {
		const email = "FirstTestUser@Example.COM";
		const lowerCaseEmail = email.toLowerCase();

		const req = signupRequest(email, "password123");
		const res = await app.fetch(req);

		expect(res.status).toBe(200);
		const json = await res.json();

		expect(json.user.email).toEqual(lowerCaseEmail);

		const cookies = res.headers.get("set-cookie");
		expect(cookies).toContain("auth-token");
	});
});

describe("POST /api/login", () => {
	it("should login a user with correct credentials", async () => {
		const email = generateRandomEmail();
		const password = "SecurePassword123!";
		await app.fetch(signupRequest(email, password));
		const res = await app.fetch(loginRequest(email, password));

		expect(res.status).toBe(200);

		const response = await res.json();
		expect(response).toEqual({
			message: "Login successful",
			user: {
				id: expect.any(String),
				email: email.toLowerCase(),
			},
		});
		const cookies = res.headers.get("set-cookie");
		expect(cookies).toContain("auth-token=");
		expect(cookies).toContain("HttpOnly");
	});

	it("should convert email to lowercase for login", async () => {
		const email = "AnotherTestUser@Example.COM";
		const lowerCaseEmail = email.toLowerCase();
		const password = "Password123";

		const signupRes = await app.fetch(signupRequest(email, password));
		expect(signupRes.status).toBe(200);

		const signupResponse = await signupRes.json();
		expect(signupResponse.user.email).toBe(lowerCaseEmail);
		const testCases = [
			{ email: "ANOTHERTESTUSER@EXAMPLE.COM", description: "uppercase" },
			{ email: "anothertestuser@example.com", description: "lowercase" },
			{ email: "AnotherTestUser@Example.Com", description: "mixed case" },
		];

		for (const testCase of testCases) {
			const res = await app.fetch(loginRequest(testCase.email, password));

			expect(res.status).toBe(200);
			const response = await res.json();
			expect(response.user.email).toBe(lowerCaseEmail);
		}
	});

	it("should return 401 with invalid password", async () => {
		const email = generateRandomEmail();
		const correctPassword = "CorrectPassword123";
		const wrongPassword = "WrongPassword456";

		await app.fetch(signupRequest(email, correctPassword));

		const res = await app.fetch(loginRequest(email, wrongPassword));

		expect(res.status).toBe(401);
		const json = await res.json();
		expect(json).toEqual({ errors: ["Invalid email or password"] });

		const cookies = res.headers.get("set-cookie");
		expect(cookies).toBeNull();
	});

	it("should return 401 with non-existent email", async () => {
		const res = await app.fetch(
			loginRequest("nonexistent@example.com", "anypassword"),
		);

		expect(res.status).toBe(401);
		const json = await res.json();
		expect(json).toEqual({ errors: ["Invalid email or password"] });
	});

	it("should validate email format", async () => {
		const res = await app.fetch(loginRequest("invalid-email", "password123"));

		expect(res.status).toBe(400);
		const json = await res.json();
		expect(json).toEqual({ errors: ["Invalid email address"] });
	});

	it("should validate password length", async () => {
		const email = generateRandomEmail();

		const res = await app.fetch(loginRequest(email, "short"));

		expect(res.status).toBe(400);
		const json = await res.json();
		expect(json).toEqual({
			errors: ["Password must be at least 8 characters long"],
		});
	});

	it("should be case-sensitive for password", async () => {
		const email = generateRandomEmail();
		const password = "Password123";
		const wrongCasePassword = "PASSWORD123";

		await app.fetch(signupRequest(email, password));

		const res = await app.fetch(loginRequest(email, wrongCasePassword));

		expect(res.status).toBe(401);
	});

	it("should handle special characters in email and password", async () => {
		const email = "user.test+tag@example-domain.com";
		const lowerCaseEmail = email.toLowerCase();
		const password = "P@ssw0rd!123#$%^&*()";

		const signupRes = await app.fetch(signupRequest(email, password));
		expect(signupRes.status).toBe(200);

		const signupResponse = await signupRes.json();
		expect(signupResponse.user.email).toBe(lowerCaseEmail);

		const loginRes = await app.fetch(loginRequest(email, password));

		expect(loginRes.status).toBe(200);
		const response = await loginRes.json();
		expect(response.user.email).toBe(lowerCaseEmail);
	});

	it("should not expose password hash in response", async () => {
		const email = generateRandomEmail();
		const password = "TestPassword123";

		await app.fetch(signupRequest(email, password));

		const res = await app.fetch(loginRequest(email, password));

		const response = await res.json();
		expect(response).toEqual({
			message: "Login successful",
			user: {
				id: expect.any(String),
				email: email.toLowerCase(),
			},
		});
		expect(Object.keys(response.user)).toEqual(["id", "email"]);
	});
});

describe("POST /api/logout", () => {
	it("should clear auth cookie and return success", async () => {
		const email = "test2026@example.com";
		const password = "password123";
		const signupRes = await app.fetch(signupRequest(email, password));
		expect(signupRes.status).toBe(200);

		const cookies = signupRes.headers.get("set-cookie");
		expect(cookies).toContain("auth-token=");

		const res = await app.request("/api/logout", {
			method: "POST",
			headers: {
				"Cookie": cookies || "",
			},
		});

		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({
			success: true,
			message: "Successfully logged out",
		});
	});

});
