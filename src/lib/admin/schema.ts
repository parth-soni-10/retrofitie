import { z } from "zod";

const emailPattern = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export const adminLoginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254, "Keep your email under 254 characters.")
    .regex(emailPattern, "Enter a valid email address."),
});

export type AdminLoginState = {
  status: "idle" | "sent" | "error";
  message?: string;
};

export const INITIAL_ADMIN_LOGIN_STATE: AdminLoginState = { status: "idle" };
