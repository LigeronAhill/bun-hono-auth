import { Database } from "bun:sqlite";
import { join } from "node:path";
import { Storage } from "./queries";

const dbPath = join(process.cwd(), "bun-hono-auth.sqlite");

let storage: Storage;

export const connect = (test?: boolean): Storage => {
  if (!storage) {
    if (test) {
      const db = new Database(":memory:");
      storage = new Storage(db);
      storage.migrate();
      return storage;
    } else {
      const db = new Database(dbPath);
      storage = new Storage(db);
      storage.migrate();
      return storage;
    }
  }
  return storage;
};
