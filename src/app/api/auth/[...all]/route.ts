import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/server/auth";

// Route Handler do Better Auth: /api/auth/sign-in/email, /sign-up/email, /sign-out...
export const { GET, POST } = toNextJsHandler(auth);
