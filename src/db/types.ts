import type { UUID } from "node:crypto";

export interface User {
  id: UUID;
  email: string;
  password_hash: string;
  favorite_color?: string;
  favorite_animal?: string;
  created_at: Date;
}
