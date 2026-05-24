import bcrypt from "bcryptjs";
import { ResultSetHeader } from "mysql2";
import { db } from "@/lib/db";
import { apiError, apiOk } from "@/lib/api-response";
import { createAuthToken, setAuthCookie } from "@/lib/auth";
import { registerSchema } from "@/lib/validators";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);

  if (!parsed.success) {
    return apiError(parsed.error.errors[0]?.message || "Invalid registration details");
  }

  const { name, email, password } = parsed.data;
  const passwordHash = await bcrypt.hash(password, 12);

  try {
    const [result] = await db.execute<ResultSetHeader>(
      "INSERT INTO users (name, email, password_hash) VALUES (:name, :email, :passwordHash)",
      { name, email, passwordHash }
    );

    const token = createAuthToken({ userId: result.insertId, email });
    const response = apiOk({ user: { id: result.insertId, name, email } }, 201);
    await setAuthCookie(response, token);
    return response;
  } catch (error) {
    const mysqlError = error as { code?: string };
    if (mysqlError.code === "ER_DUP_ENTRY") {
      return apiError("An account with this email already exists", 409);
    }

    console.error("Registration failed:", error);
    const message =
      process.env.NODE_ENV === "development" && error instanceof Error
        ? `Could not create account: ${error.message}`
        : "Could not create account";

    return apiError(message, 500);
  }
}
