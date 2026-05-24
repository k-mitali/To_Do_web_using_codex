import { RowDataPacket } from "mysql2";
import { db } from "@/lib/db";
import { apiError, apiOk } from "@/lib/api-response";
import { getCurrentUserFromCookies } from "@/lib/auth";

export const runtime = "nodejs";

type UserRow = RowDataPacket & {
  id: number;
  name: string;
  email: string;
};

export async function GET() {
  const currentUser = await getCurrentUserFromCookies();
  if (!currentUser) {
    return apiError("Not authenticated", 401);
  }

  const [rows] = await db.execute<UserRow[]>(
    "SELECT id, name, email FROM users WHERE id = :userId LIMIT 1",
    { userId: currentUser.userId }
  );

  if (!rows[0]) {
    return apiError("User not found", 404);
  }

  return apiOk({ user: rows[0] });
}
