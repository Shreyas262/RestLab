import { describe, expect, test } from "vitest";
import { createRateLimiter } from "./rate-limit";

function setUp({ perMinute = 100, concurrent = 100 } = {}) {
  let time = 1_000;
  return {
    limiter: createRateLimiter({ perMinute, concurrent, now: () => time }),
    wait(ms: number) {
      time += ms;
    },
  };
}

describe("createRateLimiter (NFR-05)", () => {
  test("allows the limit in a minute and refuses one more", () => {
    const { limiter } = setUp({ perMinute: 2 });

    limiter.start()?.();
    limiter.start()?.();

    expect(limiter.start()).toBeNull();
  });

  test("allows calls again when the minute is over, and not before", () => {
    const { limiter, wait } = setUp({ perMinute: 1 });
    limiter.start()?.();

    wait(59_999);
    expect(limiter.start()).toBeNull();
    wait(1);
    expect(limiter.start()).not.toBeNull();
  });

  test("starts the minute with the first call, not at a fixed time", () => {
    const { limiter, wait } = setUp({ perMinute: 2 });
    wait(50_000);
    limiter.start()?.();
    wait(20_000);
    limiter.start()?.();

    expect(limiter.start()).toBeNull();
  });

  test("refuses a call while too many are running", () => {
    const { limiter } = setUp({ concurrent: 2 });
    const finish = limiter.start();
    limiter.start();
    expect(limiter.start()).toBeNull();

    finish?.();

    expect(limiter.start()).not.toBeNull();
    expect(limiter.start()).toBeNull();
  });

  test("keeps counting running calls when a new minute starts", () => {
    const { limiter, wait } = setUp({ concurrent: 1 });
    limiter.start();
    wait(60_000);

    expect(limiter.start()).toBeNull();
  });

  test("does not count a call it refused", () => {
    const { limiter } = setUp({ perMinute: 2, concurrent: 1 });
    const finish = limiter.start();
    limiter.start();
    finish?.();

    expect(limiter.start()).not.toBeNull();
  });
});
