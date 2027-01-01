import { z } from "zod";

import { CATEGORY_LABELS, type RequestCategory } from "@/lib/requests";

const categories = Object.keys(CATEGORY_LABELS) as [RequestCategory, ...RequestCategory[]];

export const loginSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

const newPassword = z
  .string()
  .min(8, "Use at least 8 characters.")
  .max(72, "Use 72 characters or fewer.");

export const registerSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Enter your full name.")
    .max(80, "Use 80 characters or fewer."),
  room_number: z
    .string()
    .trim()
    .min(1, "Enter your room number.")
    .max(12, "Use 12 characters or fewer."),
  email: z.email("Enter a valid email address."),
  password: newPassword,
});

export const forgotPasswordSchema = z.object({ email: z.email("Enter a valid email address.") });

export const resetPasswordSchema = z.object({ password: newPassword });

export const requestSchema = z.object({
  category: z.enum(categories, "Choose a category."),
  title: z
    .string()
    .trim()
    .min(3, "Use at least 3 characters.")
    .max(80, "Use 80 characters or fewer."),
  location: z
    .string()
    .trim()
    .min(2, "Say where the problem is.")
    .max(80, "Use 80 characters or fewer."),
  description: z
    .string()
    .trim()
    .min(10, "Use at least 10 characters so the worker knows what to bring.")
    .max(1000, "Use 1000 characters or fewer."),
});

export const workerSchema = z.object({
  name: z.string().trim().min(2, "Enter the worker's name.").max(80, "Use 80 characters or fewer."),
  trade: z
    .string()
    .trim()
    .min(2, "Enter their trade, such as Plumber.")
    .max(40, "Use 40 characters or fewer."),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9 ]{7,20}$/, "Enter a phone number using digits only, such as 0800 000 0000."),
});

export const updateRequestSchema = z.object({
  status: z.enum(["open", "in_progress", "fixed"], "Choose a status."),
  // An empty choice means nobody is assigned.
  worker_id: z
    .string()
    .regex(/^\d{0,15}$/, "Choose a worker from the list.")
    .transform((value) => (value ? Number(value) : undefined)),
  note: z.string().trim().max(500, "Use 500 characters or fewer."),
});

/** What every form action returns when something needs fixing. */
export type FormState = {
  message?: string;
  success?: string;
  errors?: Record<string, string[] | undefined>;
  values?: Record<string, string>;
};

/** Checks a form. Returns clean data, or a FormState to show next to the fields. */
export function parseForm<T extends z.ZodType>(
  schema: T,
  formData: FormData,
): { data: z.infer<T>; state?: never } | { data?: never; state: FormState } {
  const values: Record<string, string> = {};
  formData.forEach((value, key) => {
    if (typeof value === "string" && !key.startsWith("$ACTION")) values[key] = value;
  });

  const result = schema.safeParse(values);
  if (result.success) return { data: result.data };

  // Never send a password back to the page.
  delete values.password;

  const errors: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    (errors[String(issue.path[0])] ??= []).push(issue.message);
  }
  return { state: { errors, values } };
}
