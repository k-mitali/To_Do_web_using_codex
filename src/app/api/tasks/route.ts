import { ResultSetHeader, RowDataPacket } from "mysql2";
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { apiError, apiOk } from "@/lib/api-response";
import { getCurrentUserFromRequest } from "@/lib/auth";
import { taskSchema } from "@/lib/validators";

export const runtime = "nodejs";

type TaskRow = RowDataPacket & {
  id: number;
  title: string;
  description: string | null;
  completed: 0 | 1;
  created_at: Date;
  updated_at: Date;
};

function serializeTask(task: TaskRow) {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    completed: Boolean(task.completed),
    createdAt: task.created_at.toISOString(),
    updatedAt: task.updated_at.toISOString()
  };
}

export async function GET(request: NextRequest) {
  const currentUser = getCurrentUserFromRequest(request);
  if (!currentUser) {
    return apiError("Not authenticated", 401);
  }

  const [rows] = await db.execute<TaskRow[]>(
    `SELECT id, title, description, completed, created_at, updated_at
     FROM tasks
     WHERE user_id = :userId
     ORDER BY completed ASC, updated_at DESC`,
    { userId: currentUser.userId }
  );

  return apiOk({ tasks: rows.map(serializeTask) });
}

export async function POST(request: NextRequest) {
  const currentUser = getCurrentUserFromRequest(request);
  if (!currentUser) {
    return apiError("Not authenticated", 401);
  }

  const body = await request.json().catch(() => null);
  const parsed = taskSchema.safeParse(body);

  if (!parsed.success) {
    return apiError(parsed.error.errors[0]?.message || "Invalid task");
  }

  const { title, description = "", completed = false } = parsed.data;
  const [result] = await db.execute<ResultSetHeader>(
    `INSERT INTO tasks (user_id, title, description, completed)
     VALUES (:userId, :title, :description, :completed)`,
    {
      userId: currentUser.userId,
      title,
      description: description || null,
      completed
    }
  );

  const [rows] = await db.execute<TaskRow[]>(
    `SELECT id, title, description, completed, created_at, updated_at
     FROM tasks
     WHERE id = :taskId AND user_id = :userId
     LIMIT 1`,
    { taskId: result.insertId, userId: currentUser.userId }
  );

  return apiOk({ task: serializeTask(rows[0]) }, 201);
}
