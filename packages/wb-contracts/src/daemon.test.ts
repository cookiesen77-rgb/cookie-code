import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import { describe, expect, it } from "vite-plus/test";

import { WbDaemonManifest, WbDaemonRequest, WbDaemonResponse } from "./daemon.ts";

const decode = <S extends Schema.Top>(schema: S, json: string) =>
  Schema.decodeUnknownOption(Schema.fromJsonString(schema))(json);

describe("wb-daemon wire schemas", () => {
  it("accepts a manifest and rejects one without a protocol version", () => {
    const manifest = { pid: 1, token: "t", socketPath: "/s", protocolVersion: 1, daemonVersion: "0.0.0" };
    expect(Option.isSome(decode(WbDaemonManifest, JSON.stringify(manifest)))).toBe(true);
    const { protocolVersion: _, ...legacy } = manifest;
    expect(Option.isNone(decode(WbDaemonManifest, JSON.stringify(legacy)))).toBe(true);
  });

  it("only knows the ping method", () => {
    expect(Option.isSome(decode(WbDaemonRequest, '{"id":"1","token":"t","method":"ping"}'))).toBe(true);
    expect(Option.isNone(decode(WbDaemonRequest, '{"id":"1","token":"t","method":"exec"}'))).toBe(true);
  });

  it("decodes both result and error responses", () => {
    const ok = decode(
      WbDaemonResponse,
      '{"id":"1","result":{"ok":true,"name":"wb-daemon","protocolVersion":1,"daemonVersion":"0.0.0","capabilities":[]}}',
    );
    expect(Option.isSome(ok)).toBe(true);
    expect(Option.isSome(decode(WbDaemonResponse, '{"id":"1","error":"bad token"}'))).toBe(true);
  });
});
