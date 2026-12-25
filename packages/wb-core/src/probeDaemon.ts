// oxlint-disable effecttsgo/node-builtin-import -- 控制面是一条 Unix socket 上的单行 JSON，用 node:net 足够。
import * as NodeNet from "node:net";

import {
  WB_DAEMON_PROTOCOL_VERSION,
  WbDaemonManifest,
  WbDaemonResponse,
  type WbPingResult,
} from "@t3tools/wb-contracts/daemon";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";

const PING_TIMEOUT_MS = 1_500;

const decodeManifest = Schema.decodeUnknownOption(Schema.fromJsonString(WbDaemonManifest));
const decodeResponse = Schema.decodeUnknownOption(Schema.fromJsonString(WbDaemonResponse));

export const wbDaemonDir = (home: string, path: Path.Path) => path.join(home, "wb");
export const wbDaemonManifestPath = (home: string, path: Path.Path) =>
  path.join(wbDaemonDir(home, path), "daemon.json");
export const wbDaemonSocketPath = (home: string, path: Path.Path) =>
  path.join(wbDaemonDir(home, path), "daemon.sock");

const pingSocket = (socketPath: string, token: string) =>
  Effect.callback<string | undefined>((resume) => {
    let buffered = "";
    const socket = NodeNet.createConnection(socketPath);
    const finish = (line: string | undefined) => {
      socket.destroy();
      resume(Effect.succeed(line));
    };
    socket.setTimeout(PING_TIMEOUT_MS, () => finish(undefined));
    socket.on("error", () => finish(undefined));
    socket.on("connect", () => {
      socket.write(`${JSON.stringify({ id: "probe", token, method: "ping" })}\n`);
    });
    socket.on("data", (chunk) => {
      buffered += chunk.toString("utf8");
      const newline = buffered.indexOf("\n");
      if (newline >= 0) finish(buffered.slice(0, newline));
    });
    socket.on("end", () => finish(undefined));
    return Effect.sync(() => socket.destroy());
  });

/**
 * 探测本机 wb-daemon：读 `<home>/wb/daemon.json`，连 socket 发一次 ping。
 * daemon 不在（没有清单、协议版本不符、socket 连不上、响应不对）一律返回 None，调用方据此跳过 wb 功能。
 */
export const probeWbDaemon = Effect.fn("wb.probeDaemon")(function* (home: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const raw = yield* fs
    .readFileString(wbDaemonManifestPath(home, path))
    .pipe(Effect.option);
  const manifest = Option.flatMap(raw, decodeManifest).pipe(
    Option.filter((value) => value.protocolVersion === WB_DAEMON_PROTOCOL_VERSION),
  );
  if (Option.isNone(manifest)) return Option.none<WbPingResult>();
  const line = yield* pingSocket(manifest.value.socketPath, manifest.value.token);
  return Option.flatMap(Option.fromUndefinedOr(line), decodeResponse).pipe(
    Option.flatMap((response) =>
      "result" in response ? Option.some(response.result) : Option.none<WbPingResult>(),
    ),
    Option.filter((result) => result.protocolVersion === WB_DAEMON_PROTOCOL_VERSION),
  );
});
