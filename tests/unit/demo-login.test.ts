import { afterEach, describe, expect, it, vi } from "vitest";
import { DEMO_LOGIN, getShownDemoLogin } from "@/lib/demo-login";

describe("getShownDemoLogin", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("shows the login on a demo site", () => {
    vi.stubEnv("DEMO_LOGIN", "true");
    expect(getShownDemoLogin()).toEqual(DEMO_LOGIN);
  });

  it.each([undefined, "", "false", "1", "TRUE"])("shows nothing when DEMO_LOGIN is %j", (value) => {
    vi.stubEnv("DEMO_LOGIN", value);
    expect(getShownDemoLogin()).toBeNull();
  });
});
