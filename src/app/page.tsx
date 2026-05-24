"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Circle,
  Loader2,
  LogOut,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Save,
  Trash2,
  X
} from "lucide-react";
import type { Task } from "@/types/task";

type User = {
  id: number;
  name: string;
  email: string;
};

type Mode = "login" | "register";

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [authMode, setAuthMode] = useState<Mode>("login");
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTask, setNewTask] = useState({ title: "", description: "" });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingTask, setEditingTask] = useState({ title: "", description: "" });
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const stats = useMemo(() => {
    const completed = tasks.filter((task) => task.completed).length;
    return {
      completed,
      remaining: tasks.length - completed
    };
  }, [tasks]);

  useEffect(() => {
    async function bootstrap() {
      const response = await fetch("/api/auth/me");
      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
        await loadTasks();
      }
      setIsLoading(false);
    }

    bootstrap();
  }, []);

  async function request<T>(url: string, options?: RequestInit): Promise<T> {
    const response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options?.headers || {})
      }
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || "Something went wrong");
    }
    return data;
  }

  async function loadTasks() {
    const data = await request<{ tasks: Task[] }>("/api/tasks");
    setTasks(data.tasks);
  }

  async function submitAuth(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSaving(true);

    try {
      const endpoint = authMode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        authMode === "login"
          ? { email: authForm.email, password: authForm.password }
          : authForm;
      const data = await request<{ user: User }>(endpoint, {
        method: "POST",
        body: JSON.stringify(payload)
      });
      setUser(data.user);
      setAuthForm({ name: "", email: "", password: "" });
      await loadTasks();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to continue");
    } finally {
      setIsSaving(false);
    }
  }

  async function addTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newTask.title.trim()) return;

    setError("");
    setIsSaving(true);
    try {
      const data = await request<{ task: Task }>("/api/tasks", {
        method: "POST",
        body: JSON.stringify(newTask)
      });
      setTasks((current) => [data.task, ...current]);
      setNewTask({ title: "", description: "" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to add task");
    } finally {
      setIsSaving(false);
    }
  }

  async function toggleTask(task: Task) {
    const data = await request<{ task: Task }>(`/api/tasks/${task.id}`, {
      method: "PUT",
      body: JSON.stringify({ completed: !task.completed })
    });
    setTasks((current) => current.map((item) => (item.id === task.id ? data.task : item)));
  }

  function beginEdit(task: Task) {
    setEditingId(task.id);
    setEditingTask({ title: task.title, description: task.description || "" });
  }

  async function saveEdit(taskId: number) {
    setError("");
    try {
      const data = await request<{ task: Task }>(`/api/tasks/${taskId}`, {
        method: "PUT",
        body: JSON.stringify(editingTask)
      });
      setTasks((current) => current.map((task) => (task.id === taskId ? data.task : task)));
      setEditingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update task");
    }
  }

  async function deleteTask(taskId: number) {
    await request(`/api/tasks/${taskId}`, { method: "DELETE" });
    setTasks((current) => current.filter((task) => task.id !== taskId));
  }

  async function logout() {
    await request("/api/auth/logout", { method: "POST" });
    setUser(null);
    setTasks([]);
  }

  if (isLoading) {
    return (
      <main className="centered-page">
        <Loader2 className="spin" aria-hidden="true" />
      </main>
    );
  }

  if (!user) {
    return (
      <main className="auth-page">
        <section className="auth-panel" aria-labelledby="auth-title">
          <div>
            <p className="eyebrow">Taskly</p>
            <h1 id="auth-title">Plan the work. Keep the day tidy.</h1>
            <p className="muted">
              Sign in to keep your personal task list stored securely in MySQL.
            </p>
          </div>

          <div className="mode-switch" role="tablist" aria-label="Authentication mode">
            <button
              className={authMode === "login" ? "active" : ""}
              type="button"
              onClick={() => setAuthMode("login")}
            >
              Login
            </button>
            <button
              className={authMode === "register" ? "active" : ""}
              type="button"
              onClick={() => setAuthMode("register")}
            >
              Register
            </button>
          </div>

          <form className="stack" onSubmit={submitAuth}>
            {authMode === "register" && (
              <label>
                Name
                <input
                  value={authForm.name}
                  onChange={(event) => setAuthForm({ ...authForm, name: event.target.value })}
                  placeholder="Mitesh"
                  required
                />
              </label>
            )}
            <label>
              Email
              <input
                type="email"
                value={authForm.email}
                onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })}
                placeholder="you@example.com"
                required
              />
            </label>
            <label>
              Password
              <span className="password-field">
                <input
                  type={showPassword ? "text" : "password"}
                  value={authForm.password}
                  onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })}
                  placeholder="Minimum 6 characters"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>
            {error && <p className="error">{error}</p>}
            <button className="primary-button" type="submit" disabled={isSaving}>
              {isSaving ? <Loader2 className="spin" /> : null}
              {authMode === "login" ? "Login" : "Create account"}
            </button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Taskly</p>
          <h1>Welcome, {user.name}</h1>
        </div>
        <button className="icon-text-button" type="button" onClick={logout}>
          <LogOut size={18} />
          Logout
        </button>
      </header>

      <section className="summary-grid" aria-label="Task summary">
        <div>
          <span>Total</span>
          <strong>{tasks.length}</strong>
        </div>
        <div>
          <span>Remaining</span>
          <strong>{stats.remaining}</strong>
        </div>
        <div>
          <span>Completed</span>
          <strong>{stats.completed}</strong>
        </div>
      </section>

      <form className="task-compose" onSubmit={addTask}>
        <input
          value={newTask.title}
          onChange={(event) => setNewTask({ ...newTask, title: event.target.value })}
          placeholder="Add a new task"
          required
        />
        <input
          value={newTask.description}
          onChange={(event) => setNewTask({ ...newTask, description: event.target.value })}
          placeholder="Optional note"
        />
        <button className="primary-button compact" type="submit" disabled={isSaving}>
          <Plus size={18} />
          Add
        </button>
      </form>

      {error && <p className="error">{error}</p>}

      <section className="task-list" aria-label="Tasks">
        {tasks.length === 0 ? (
          <div className="empty-state">
            <h2>No tasks yet</h2>
            <p className="muted">Add your first task and it will appear here.</p>
          </div>
        ) : (
          tasks.map((task) => (
            <article className={task.completed ? "task-card done" : "task-card"} key={task.id}>
              <button
                className="check-button"
                type="button"
                onClick={() => toggleTask(task)}
                aria-label={task.completed ? "Mark incomplete" : "Mark complete"}
              >
                {task.completed ? <Check size={18} /> : <Circle size={18} />}
              </button>

              {editingId === task.id ? (
                <div className="task-edit">
                  <input
                    value={editingTask.title}
                    onChange={(event) =>
                      setEditingTask({ ...editingTask, title: event.target.value })
                    }
                  />
                  <textarea
                    value={editingTask.description}
                    onChange={(event) =>
                      setEditingTask({ ...editingTask, description: event.target.value })
                    }
                    rows={3}
                  />
                </div>
              ) : (
                <div className="task-content">
                  <h2>{task.title}</h2>
                  {task.description ? <p>{task.description}</p> : null}
                </div>
              )}

              <div className="task-actions">
                {editingId === task.id ? (
                  <>
                    <button type="button" title="Save task" onClick={() => saveEdit(task.id)}>
                      <Save size={18} />
                    </button>
                    <button type="button" title="Cancel edit" onClick={() => setEditingId(null)}>
                      <X size={18} />
                    </button>
                  </>
                ) : (
                  <>
                    <button type="button" title="Edit task" onClick={() => beginEdit(task)}>
                      <Pencil size={18} />
                    </button>
                    <button type="button" title="Delete task" onClick={() => deleteTask(task.id)}>
                      <Trash2 size={18} />
                    </button>
                  </>
                )}
              </div>
            </article>
          ))
        )}
      </section>
    </main>
  );
}
