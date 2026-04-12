import type { PeerIdentityMode } from "../../src/shared/ws/peer.js";

export class PeerIdentityManager {
  private currentMode: PeerIdentityMode = "pseudonym";
  private updatedAt: number = Date.now();

  getMode(): PeerIdentityMode {
    return this.currentMode;
  }

  getUpdatedAt(): number {
    return this.updatedAt;
  }

  updateMode(nextMode: PeerIdentityMode): PeerIdentityMode {
    this.currentMode = nextMode;
    this.updatedAt = Date.now();
    return this.currentMode;
  }
}
