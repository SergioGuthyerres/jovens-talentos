import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins";
import { db } from "./db";
import * as schema from "./db/schema";

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    autoSignIn: false, // a conta nova fica pendente; a pessoa entra depois
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 dias
    updateAge: 60 * 60 * 24, // renova uma vez por dia de uso
  },
  rateLimit: { enabled: true, window: 60, max: 30 },
  plugins: [
    // Papéis: pendente (conta nova, sem acesso), tutor e admin.
    admin({ defaultRole: "pendente", adminRoles: ["admin"] }),
    nextCookies(), // precisa ser o último: grava o cookie dentro das Server Actions
  ],
});
