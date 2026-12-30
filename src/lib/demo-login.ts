export interface DemoLogin {
  email: string;
  password: string;
}

/** Login of the supplier that `npm run db:seed` creates. Public: it is in the repo, so it must never open real data. */
export const DEMO_LOGIN: DemoLogin = { email: "maria@example.com", password: "demo1234" };

/** @returns The login to fill in on the login page, or null everywhere except on a demo site (`DEMO_LOGIN=true`). */
export function getPrefilledDemoLogin(): DemoLogin | null {
  return process.env.DEMO_LOGIN === "true" ? DEMO_LOGIN : null;
}
