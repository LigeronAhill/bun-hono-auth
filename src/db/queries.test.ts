import { describe, expect, it } from "bun:test";
import { generateRandomEmail } from "../utils/test-helpers";
import { connect } from "./db";

describe("insertUser", () => {
  const storage = connect(true);
  it("should insert a user into the database", async () => {
    const email = generateRandomEmail();
    const password = "password123";
    const createdUser = await storage.insertUser(email, password);
    expect(createdUser).toBeDefined();
  });
  it("should throw an error if the email is already in the database", async () => {
    const email = generateRandomEmail();
    const password = "password123";
    await storage.insertUser(email, password);
    try {
      await storage.insertUser(email, password);
    } catch (error) {
      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).toMatch(/Failed to insert user/);
    }
  });
  it("should throw an error if email or password is missing", async () => {
    try {
      await storage.insertUser("", "");
    } catch (error) {
      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).toMatch(
        /Email and password are required/,
      );
    }
  });
});

describe("getUserByEmail", () => {
  const storage = connect(true);

  it("should return user by email", async () => {
    const email = generateRandomEmail();
    const password = "password123";
    await storage.insertUser(email, password);
    const user = await storage.getUserByEmail(email);

    expect(user).toBeDefined();
    expect(user?.email).toBe(email);
    expect(user?.password_hash).toBeDefined();
    expect(user?.id).toBeDefined();
    expect(user?.created_at).toBeDefined();
  });

  it("should return null for non-existent email", async () => {
    const user = await storage.getUserByEmail("nonexistent@example.com");
    expect(user).toBeNull();
  });

  it("should not be case-sensitive for email", async () => {
    const email = "TestUser@Example.com";
    const password = "password123";
    const lowercaseEmail = email.toLowerCase();

    await storage.insertUser(email, password);
    const user = await storage.getUserByEmail(email);
    expect(user?.email).toBe(lowercaseEmail);
    const userLowercase = await storage.getUserByEmail(lowercaseEmail);
    expect(userLowercase?.email).toBe(lowercaseEmail);
  });

  it("should handle special characters in email", async () => {
    const email = "user.test+tags2026@example-domain.com";
    const password = "password123";

    await storage.insertUser(email, password);

    const user = await storage.getUserByEmail(email);
    expect(user?.email).toBe(email);
  });
});

describe("verifyPassword", () => {
  const storage = connect(true);

  it("should return true for correct password", async () => {
    const email = generateRandomEmail();
    const password = "MySecurePassword123!";

    await storage.insertUser(email, password);
    const isValid = await storage.verifyPassword(email, password);

    expect(isValid).toBeTrue();
  });

  it("should return false for incorrect password", async () => {
    const email = generateRandomEmail();
    const password = "CorrectPassword123";
    const wrongPassword = "WrongPassword456";

    await storage.insertUser(email, password);
    const isValid = await storage.verifyPassword(email, wrongPassword);

    expect(isValid).toBeFalse();
  });

  it("should throw error when user does not exist", async () => {
    try {
      await storage.verifyPassword("nonexistent@example.com", "password123");
    } catch (error) {
      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).toMatch(/User not found/);
    }
  });

  it("should handle special characters in passwords", async () => {
    const email = generateRandomEmail();
    const password = "P@ssw0rd!123#$%^&*()";

    await storage.insertUser(email, password);
    const isValid = await storage.verifyPassword(email, password);

    expect(isValid).toBeTrue();
  });

  it("should be case-sensitive for passwords", async () => {
    const email = generateRandomEmail();
    const password = "Password123";
    const wrongCasePassword = "pASSWORD123";

    await storage.insertUser(email, password);
    const isValid = await storage.verifyPassword(email, wrongCasePassword);

    expect(isValid).toBeFalse();
  });
});

// Интеграционный тест для нескольких операций
describe("User operations integration", () => {
  const storage = connect(true);

  it("should create, retrieve and verify user", async () => {
    const email = generateRandomEmail();
    const password = "integration-test-password";
    const createdUser = await storage.insertUser(email, password);
    expect(createdUser.email).toBe(email);
    const retrievedUser = await storage.getUserByEmail(email);
    expect(retrievedUser?.id).toBe(createdUser.id);
    expect(retrievedUser?.email).toBe(createdUser.email);
    const isVerified = await storage.verifyPassword(email, password);
    expect(isVerified).toBeTrue();
    const isWrongVerified = await storage.verifyPassword(
      email,
      "wrong-password",
    );
    expect(isWrongVerified).toBeFalse();
  });
});
