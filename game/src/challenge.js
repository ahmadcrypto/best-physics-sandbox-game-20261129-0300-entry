// The goal beyond free play: build something tall and keep it standing.
// The challenge line sits 4 metres above the ground. When any player-built
// part stays above it for HOLD_SECONDS without a break, the tower counts as
// standing and pays a bonus. Height is the live score the whole time.
import { GROUND_Y, TARGET_Y, HOLD_SECONDS, PIXELS_PER_METER } from './config.js';

export class TowerChallenge {
  constructor() {
    this.bestHeightM = 0;
    this.holdTime = 0;
    this.standing = false;
    this.score = 0;
    this.celebrated = false;
  }

  highestPlayerY(world) {
    let minY = Infinity;
    for (const b of world.bodies) {
      if (!b.playerBuilt || b.static) continue;
      for (const p of b.particles) if (p.y < minY) minY = p.y;
    }
    return minY;
  }

  update(world, dt) {
    const minY = this.highestPlayerY(world);
    const heightM = minY === Infinity ? 0 : Math.max(0, (GROUND_Y - minY) / PIXELS_PER_METER);
    if (heightM > this.bestHeightM) {
      this.bestHeightM = heightM;
      this.score = Math.round(this.bestHeightM * 100);
    }
    const above = minY < TARGET_Y;
    if (above && !this.standing) {
      this.holdTime += dt;
      if (this.holdTime >= HOLD_SECONDS) {
        this.standing = true;
        this.score += 500;
        this.celebrated = true;
      }
    } else if (!above) {
      this.holdTime = 0;
    }
    return { heightM, above, holdTime: this.holdTime, standing: this.standing };
  }

  reset() {
    this.bestHeightM = 0;
    this.holdTime = 0;
    this.standing = false;
    this.score = 0;
    this.celebrated = false;
  }
}
