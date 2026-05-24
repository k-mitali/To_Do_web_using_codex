import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters")
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required")
});

export const taskSchema = z.object({
  title: z.string().trim().min(1, "Task title is required").max(180),
  description: z.string().trim().max(5000).optional().or(z.literal("")),
  completed: z.boolean().optional()
});

export const taskUpdateSchema = taskSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  "At least one task field is required"
);
