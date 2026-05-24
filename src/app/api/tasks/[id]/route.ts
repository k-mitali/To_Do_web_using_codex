import { ResultSetHeader, RowDataPacket } from "mysql2";
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { apiError, apiOk } from "@/lib/api-response";
import { getCurrentUserFromRequest } from "@/lib/auth";
import { taskUpdateSchema } from "@/lib/validators";

export const runtime = "nodejs";

type Params = {
  params: Promise<{ id: string }>;
};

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

export async function PUT(request: NextRequest, { params }: Params) {
  const currentUser = getCurrentUserFromRequest(request);
  if (!currentUser) {
    return apiError("Not authenticated", 401);
  }

  const taskId = Number((await params).id);
  if (!Number.isInteger(taskId)) {
    return apiError("Invalid task id");
  }

  const body = await request.json().catch(() => null);
  const parsed = taskUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(parsed.error.errors[0]?.message || "Invalid task update");
  }

  const updates = parsed.data;
  await db.execute<ResultSetHeader>(
    `UPDATE tasks
     SET
      title = COALESCE(:title, title),
      description = CASE WHEN :hasDescription THEN :description ELSE description END,
      completed = COALESCE(:completed, completed)
     WHERE id = :taskId AND user_id = :userId`,
    {
      title: updates.title ?? null,
      hasDescription: Object.prototype.hasOwnProperty.call(updates, "description"),
      description: updates.description || null,
      completed: typeof updates.completed === "boolean" ? updates.completed : null,
      taskId,
      userId: currentUser.userId
    }
  );

  const [rows] = await db.execute<TaskRow[]>(
    `SELECT id, title, description, completed, created_at, updated_at
     FROM tasks
     WHERE id = :taskId AND user_id = :userId
     LIMIT 1`,
    { taskId, userId: currentUser.userId }
  );

  if (!rows[0]) {
    return apiError("Task not found", 404);
  }

  return apiOk({ task: serializeTask(rows[0]) });
}

export async function DELETE(request: NextRequest, { params }: Params) {
  const currentUser = getCurrentUserFromRequest(request);
  if (!currentUser) {
    return apiError("Not authenticated", 401);
  }

  const taskId = Number((await params).id);
  if (!Number.isInteger(taskId)) {
    return apiError("Invalid task id");
  }

  const [result] = await db.execute<ResultSetHeader>(
    "DELETE FROM tasks WHERE id = :taskId AND user_id = :userId",
    { taskId, userId: currentUser.userId }
  );

  if (result.affectedRows === 0) {
    return apiError("Task not found", 404);
  }

  return apiOk({ success: true });
}
