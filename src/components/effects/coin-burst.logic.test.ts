import { describe, expect, it, vi } from "vitest";
import { COIN_LIFETIME_MS, MAX_COINS } from "./coin-burst.config";
import { coinOpacity, spawnCoins, startCoinBurst, stepCoin } from "./coin-burst.logic";
import type { CoinBurstHost } from "./effects.types";

function fakeHost() {
  const frames = new Map<number, (time: number) => void>();
  let id = 0;
  const removed = vi.fn();
  const host: CoinBurstHost = {
    addCoin: () => ({ place: vi.fn(), remove: removed }),
    requestFrame: (step) => {
      frames.set(++id, step);
      return id;
    },
    cancelFrame: vi.fn((frame: number) => void frames.delete(frame)),
    random: () => 0.5,
  };
  const tick = (time: number) => {
    const pending = [...frames.entries()];
    frames.clear();
    pending.forEach(([, step]) => step(time));
  };
  return { host, frames, removed, tick };
}

describe("coin physics", () => {
  it("never throws more than the cap", () => {
    expect(spawnCoins(100)).toHaveLength(MAX_COINS);
  });

  it("throws coins up, then gravity pulls them down", () => {
    const [coin] = spawnCoins(1, () => 0.5);
    expect(coin.vy).toBeLessThan(0);
    const later = stepCoin(coin, 1000);
    expect(later.vy).toBeGreaterThan(coin.vy);
  });

  it("fades out over its lifetime", () => {
    const [coin] = spawnCoins(1);
    expect(coinOpacity(coin)).toBe(1);
    expect(coinOpacity({ ...coin, age: COIN_LIFETIME_MS })).toBe(0);
  });
});

describe("startCoinBurst", () => {
  it("removes every coin and stops once they have faded", () => {
    const { host, frames, removed, tick } = fakeHost();
    startCoinBurst(host, 5);
    tick(0);
    tick(COIN_LIFETIME_MS + 1);
    expect(removed).toHaveBeenCalledTimes(5);
    expect(frames.size).toBe(0);
  });

  it("stop() cancels the frame and removes the coins at once (unmount)", () => {
    const { host, frames, removed, tick } = fakeHost();
    const stop = startCoinBurst(host, 4);
    tick(0);
    stop();
    expect(host.cancelFrame).toHaveBeenCalled();
    expect(frames.size).toBe(0);
    expect(removed).toHaveBeenCalledTimes(4);
  });
});
