import type { Database } from "bun:sqlite";
import type { User } from "./types";

export class Storage {
	private db: Database;
	constructor(db: Database) {
		this.db = db;
	}
	close() {
		this.db.close();
	}
	migrate() {
		this.db.run(`
			CREATE TABLE IF NOT EXISTS users (
				id TEXT PRIMARY KEY,
				email TEXT NOT NULL UNIQUE,
				password_hash TEXT NOT NULL,
				favorite_color TEXT,
				favorite_animal TEXT,
				created_at DATETIME DEFAULT CURRENT_TIMESTAMP
			);
		`);
	}
	async insertUser(email: string, password: string): Promise<User> {
		if (!email || !password) {
			throw new Error("Email and password are required");
		}
		const query = this.db.prepare(`
			INSERT INTO users (id, email, password_hash)
			VALUES (?, ?, ?)
			RETURNING *;
		`);
		const id = crypto.randomUUID();
		const hash = await Bun.password.hash(password);
		try {
			const result = query.get(id, email.trim().toLowerCase(), hash) as User;
			return result;
		} catch (error) {
			console.error(error);
			throw new Error("Failed to insert user");
		}
	}
	async getUserByEmail(email: string): Promise<User | null> {
		const query = this.db.prepare(`
			SELECT * FROM users WHERE email = ?;
		`);
		try {
			const result = query.get(email.trim().toLowerCase()) as User | null;
			return result;
		} catch (error) {
			console.error(error);
			throw new Error("Failed to get user");
		}
	}
	async verifyPassword(email: string, password: string): Promise<boolean> {
		const user = await this.getUserByEmail(email);
		if (!user) {
			throw new Error("User not found");
		}
		return await Bun.password.verify(password, user.password_hash);
	}
	async getUserByID(id: string): Promise<User | null> {
		const query = this.db.prepare(`
			SELECT * FROM users WHERE id = ?;
		`);
		try {
			const result = query.get(id) as User | null;
			return result;
		} catch (error) {
			console.error(error);
			throw new Error("Failed to get user");
		}
	}
}
