// Run: node --test lib/watch-limit.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { trackWatched } from "./watch-limit.ts";

test("normal playback advances the furthest point", () => {
  assert.deepEqual(trackWatched(11, 100, 10), { furthest: 11, rewindTo: null });
});
test("skipping ahead is rewound and never counts", () => {
  assert.deepEqual(trackWatched(95, 100, 10), { furthest: 10, rewindTo: 10 });
});
test("going back keeps the furthest point", () => {
  assert.deepEqual(trackWatched(3, 100, 40), { furthest: 40, rewindTo: null });
});
