import { apiOk } from "@/lib/api-response";
import { clearAuthCookie } from "@/lib/auth";

export async function POST() {
  const response = apiOk({ success: true });
  await clearAuthCookie(response);
  return response;
}
