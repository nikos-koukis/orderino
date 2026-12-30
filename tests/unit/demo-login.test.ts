import { afterEach, describe, expect, it, vi } from "vitest";
import { DEMO_LOGIN, getPrefilledDemoLogin } from "@/lib/demo-login";

describe("getPrefilledDemoLogin", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("fills in the login on a demo site", () => {
    vi.stubEnv("DEMO_LOGIN", "true");
    expect(getPrefilledDemoLogin()).toEqual(DEMO_LOGIN);
  });

  it.each([undefined, "", "false", "1", "TRUE"])("fills in nothing when DEMO_LOGIN is %j", (value) => {
    vi.stubEnv("DEMO_LOGIN", value);
    expect(getPrefilledDemoLogin()).toBeNull();
  });
});
