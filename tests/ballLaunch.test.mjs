import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";

test("capped launch velocity and first floor intercept use the same vector", async (context) => {
  const vite = await createServer({
    configFile: false,
    optimizeDeps: { noDiscovery: true },
    server: { middlewareMode: true, ws: false },
  });
  context.after(() => vite.close());

  const { calculateBallLaunch, estimateFloorIntercept } =
    await vite.ssrLoadModule("/src/physics/ballLaunch.ts");
  const launch = calculateBallLaunch({ x: 180, y: -240 });
  const capped = calculateBallLaunch({ x: 360, y: -480 });

  assert.equal(capped.speed, 3600);
  assert.equal(capped.vx, launch.vx);
  assert.equal(capped.vy, launch.vy);
  assert.ok(capped.vy < 0);

  const floor = estimateFloorIntercept(capped, 0, 2880);
  assert.ok(floor);
  assert.ok(Math.abs(floor.time - 2) < 1e-9);
  const angle = Math.atan2(-capped.vy, Math.abs(capped.vx));
  const sameHeightRange = capped.speed ** 2 * Math.sin(2 * angle) / 2880;
  assert.ok(Math.abs(floor.distance - sameHeightRange) < 1e-9);
  assert.equal(estimateFloorIntercept(capped, 0, 0), null);
});
