import { describe, expect, it } from "vitest";

import { PeerIdentityManager } from "./peer-identity-manager.js";

describe("PeerIdentityManager", () => {
  it("defaults to pseudonym mode", () => {
    const manager = new PeerIdentityManager();

    expect(manager.getMode()).toBe("pseudonym");
  });

  it("updates the peer identity mode", () => {
    const manager = new PeerIdentityManager();

    const updatedMode = manager.updateMode("anonymous");

    expect(updatedMode).toBe("anonymous");
    expect(manager.getMode()).toBe("anonymous");
    expect(manager.getUpdatedAt()).toBeTypeOf("number");
  });
});
