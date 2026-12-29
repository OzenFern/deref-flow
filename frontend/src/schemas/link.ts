import { z } from "zod";

const isHttpUrl = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

export const linkSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, "URL is required")
    .max(2048, "URL must be at most 2048 characters")
    .refine(isHttpUrl, "Enter a valid http(s) URL"),
  expires_at: z.string().refine(
    (value) => {
      if (value === "") return true;
      const time = new Date(value).getTime();
      return !Number.isNaN(time) && time > Date.now();
    },
    { message: "Expiry must be a future date" },
  ),
  is_active: z.boolean().optional(),
});

export type LinkFormInput = z.infer<typeof linkSchema>;
