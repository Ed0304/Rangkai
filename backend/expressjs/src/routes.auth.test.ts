import { describe, expect, it, vi } from "vitest";

vi.mock("./config/firebase", () => ({ db: {} }));

import { requireAuth } from "./middleware/requireAuth";
import { router } from "./routes";

interface StackLayer {
  route?: { path: string; methods: Record<string, boolean>; stack: { handle: unknown }[] };
}

function protectedRoutes(): { method: string; path: string; guarded: boolean }[] {
  const found: { method: string; path: string; guarded: boolean }[] = [];
  for (const layer of (router.stack as StackLayer[])) {
    if (!layer.route) continue;
    const guarded = layer.route.stack.some((entry) => entry.handle === requireAuth);
    for (const method of Object.keys(layer.route.methods)) {
      if (layer.route.methods[method]) {
        found.push({ method: method.toUpperCase(), path: layer.route.path, guarded });
      }
    }
  }
  return found;
}

describe("message route protection", () => {
  it.each([
    ["POST", "/messages"],
    ["GET", "/messages"],
    ["GET", "/messages/:id"],
    ["DELETE", "/messages/:id"],
    ["POST", "/predict"],
    ["POST", "/messaging/telegram/pair"],
    ["GET", "/messaging/telegram/status"],
    ["DELETE", "/messaging/telegram/unlink"],
    ["POST", "/messaging/telegram/send"],
  ])("%s %s requires Firebase auth", (method, path) => {
    const route = protectedRoutes().find((r) => r.method === method && r.path === path);
    expect(route, `${method} ${path} is not registered`).toBeDefined();
    expect(route?.guarded).toBe(true);
  });
});
