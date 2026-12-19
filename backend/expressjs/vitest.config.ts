import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Compiled CommonJS output cannot import vitest; run sources only so
    // `npm test` stays green regardless of build state.
    exclude: ["**/node_modules/**", "**/dist/**"],
  },
});
