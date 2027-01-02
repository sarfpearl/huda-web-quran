import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const swPath = path.join(root, "public/sw.js");
const clipCachePath = path.join(root, "src/lib/clipCache.ts");

test("activate keeps clips cache, unrelated caches, and current caches while deleting old huda caches", async () => {
  const swSource = fs.readFileSync(swPath, "utf8");
  const clipCacheSource = fs.readFileSync(clipCachePath, "utf8");

  const clipMatch = clipCacheSource.match(/const\s+CACHE_NAME\s*=\s*["']([^"']+)["']/);
  assert.ok(clipMatch, "CACHE_NAME not found in src/lib/clipCache.ts");
  const clipCacheName = clipMatch[1];
  assert.match(clipCacheName, /^huda-clips-/, "CACHE_NAME must keep the huda-clips- prefix");

  const versionMatch = swSource.match(/const\s+VERSION\s*=\s*["']([^"']+)["']/);
  assert.ok(versionMatch, "VERSION not found in public/sw.js");
  const version = versionMatch[1];

  const oldCaches = [
    "huda-pages-v6",
    "huda-static-v6",
    "huda-data-v6",
    "huda-images-v6",
  ];
  const currentCaches = [
    `huda-pages-${version}`,
    `huda-static-${version}`,
    `huda-data-${version}`,
    `huda-images-${version}`,
  ];
  const keptCaches = [clipCacheName, "other-app", ...currentCaches];

  const store = new Set([...keptCaches, ...oldCaches]);
  const deleted = [];
  let claimed = false;
  const listeners = new Map();

  const caches = {
    async keys() {
      return [...store];
    },
    async delete(name) {
      deleted.push(name);
      return store.delete(name);
    },
    async open() {
      return {
        async addAll() {},
        async match() {},
        async put() {},
        async delete() {},
        async keys() {
          return [];
        },
      };
    },
  };

  const clients = {
    async claim() {
      claimed = true;
    },
    async matchAll() {
      return [];
    },
    async openWindow() {},
  };

  const self = {
    location: { origin: "https://example.test" },
    registration: { showNotification: async () => {} },
    skipWaiting: async () => {},
    clients,
    addEventListener(type, handler) {
      listeners.set(type, handler);
    },
  };

  const context = vm.createContext({
    self,
    caches,
    clients,
    URL,
    Promise,
    Map,
    Set,
    setTimeout,
    clearTimeout,
  });

  vm.runInContext(swSource, context, { filename: swPath });

  const activate = listeners.get("activate");
  assert.equal(typeof activate, "function", "activate listener must be registered");

  const waited = [];
  activate({
    waitUntil(promise) {
      waited.push(promise);
    },
  });
  await Promise.all(waited);

  assert.equal(claimed, true, "clients.claim() should be called");

  for (const name of keptCaches) {
    assert.equal(store.has(name), true, `${name} must stay`);
    assert.equal(deleted.includes(name), false, `${name} must not be deleted`);
  }

  for (const name of oldCaches) {
    assert.equal(store.has(name), false, `${name} must be deleted`);
    assert.equal(deleted.includes(name), true, `${name} delete should be called`);
  }
});
