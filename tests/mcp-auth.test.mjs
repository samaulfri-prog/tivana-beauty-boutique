import { test } from "bun:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { oauthReturnPath } from "../src/lib/oauth-return-path.ts";

const manifest = JSON.parse(
  readFileSync(new URL("../.lovable/mcp/manifest.json", import.meta.url), "utf8"),
);

test("the product catalogue MCP requires verified OAuth sign-in", () => {
  assert.equal(manifest.auth.type, "oauth");
  assert.equal(manifest.auth.require_oauth_client_claim, true);
  assert.deepEqual(manifest.auth.accepted_audiences, ["authenticated"]);
});

test("OAuth return paths preserve local requests and reject external destinations", () => {
  assert.equal(
    oauthReturnPath("/.lovable/oauth/consent?authorization_id=abc"),
    "/.lovable/oauth/consent?authorization_id=abc",
  );
  assert.equal(oauthReturnPath("https://example.com"), "/");
  assert.equal(oauthReturnPath("//example.com"), "/");
  assert.equal(oauthReturnPath("/" + "\\" + "example.com"), "/");
});