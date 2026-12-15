import {
  COIN_COUNT,
  COIN_GRAVITY,
  COIN_LIFETIME_MS,
  COIN_LIFT_MAX,
  COIN_LIFT_MIN,
  COIN_SPIN,
  COIN_SPREAD,
  MAX_COINS,
} from "./coin-burst.config";
import type { Coin, CoinBurstHost } from "./effects.types";

/** A handful of coins at the spill point, thrown up and out. */
export function spawnCoins(count: number, random: () => number = Math.random): Coin[] {
  return Array.from({ length: Math.min(count, MAX_COINS) }, () => ({
    x: 0,
    y: 0,
    vx: (random() * 2 - 1) * COIN_SPREAD,
    vy: -(COIN_LIFT_MIN + random() * (COIN_LIFT_MAX - COIN_LIFT_MIN)),
    rotation: 0,
    spin: (random() * 2 - 1) * COIN_SPIN,
    age: 0,
  }));
}

/** Moves a coin on by dt milliseconds under gravity. */
export function stepCoin(coin: Coin, dt: number): Coin {
  const s = dt / 1000;
  const vy = coin.vy + COIN_GRAVITY * s;
  return { ...coin, x: coin.x + coin.vx * s, y: coin.y + vy * s, vy, rotation: coin.rotation + coin.spin * s, age: coin.age + dt };
}

/** 1 when thrown, fading to 0 at the end of its life. */
export function coinOpacity(coin: Coin): number {
  return Math.max(0, 1 - coin.age / COIN_LIFETIME_MS);
}

export const isAlive = (coin: Coin) => coin.age < COIN_LIFETIME_MS;

/** Runs one spill until every coin has faded. Returns stop(), which cancels the frame and removes every coin. */
export function startCoinBurst(host: CoinBurstHost, count = COIN_COUNT): () => void {
  let coins = spawnCoins(count, host.random);
  let nodes = coins.map(() => host.addCoin());
  let last: number | null = null;
  let frame = 0;

  function step(time: number) {
    const dt = last === null ? 0 : time - last;
    last = time;
    const next: Coin[] = [];
    const kept: typeof nodes = [];
    coins.forEach((coin, i) => {
      const moved = stepCoin(coin, dt);
      if (isAlive(moved)) {
        nodes[i].place(moved, coinOpacity(moved));
        next.push(moved);
        kept.push(nodes[i]);
      } else {
        nodes[i].remove();
      }
    });
    coins = next;
    nodes = kept;
    frame = coins.length ? host.requestFrame(step) : 0;
  }

  frame = host.requestFrame(step);
  return () => {
    if (frame) host.cancelFrame(frame);
    nodes.forEach((node) => node.remove());
    coins = [];
    nodes = [];
  };
}
