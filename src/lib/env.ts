import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET needs at least 32 characters"),
});

type Env = z.infer<typeof envSchema>;

/**
 * Reads one validated environment variable. Checked on use, not on import,
 * so `next build` and the seed script only need the variables they touch.
 */
export function getEnv<Name extends keyof Env>(name: Name): Env[Name] {
  const result = envSchema.shape[name].safeParse(process.env[name]);
  if (!result.success) {
    throw new Error(`Invalid environment variable ${name}: ${result.error.issues[0]?.message}`);
  }
  return result.data as Env[Name];
}
