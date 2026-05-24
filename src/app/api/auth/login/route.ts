import bcrypt from "bcryptjs";
import { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { apiError, apiOk } from "@/lib/api-response";
import { createAuthToken, setAuthCookie } from "@/lib/auth";
import { loginSchema } from "@/lib/validators";

export const runtime = "nodejs";

type UserRow = RowDataPacket & {
  id: number;
  name: string;
  email: string;
  password_hash: string;
};

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);

  if (!parsed.success) {
    return apiError(parsed.error.errors[0]?.message || "Invalid login details");
  }

  const { email, password } = parsed.data;
  const [rows] = await db.execute<UserRow[]>(
    "SELECT id, name, email, password_hash FROM users WHERE email = :email LIMIT 1",
    { email }
  );

  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return apiError("Invalid email or password", 401);
  }

  const token = createAuthToken({ userId: user.id, email: user.email });
  const response = apiOk({ user: { id: user.id, name: user.name, email: user.email } });
  await setAuthCookie(response, token);
  return response;
}
