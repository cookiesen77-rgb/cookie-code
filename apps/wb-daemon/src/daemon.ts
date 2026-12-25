// oxlint-disable effecttsgo/node-builtin-import -- 常驻进程没有 Effect 运行时；控制面是 Unix socket 上按行 JSON，node:net / fs 足够。
import * as NodeCrypto from "node:crypto";
import * as NodeFS from "node:fs";
import * as NodeNet from "node:net";
import * as NodePath from "node:path";

import {
  WB_DAEMON_PROTOCOL_VERSION,
  WbDaemonRequest,
  WbDaemonResponse,
  type WbDaemonManifest,
  type WbPingResult,
} from "@t3tools/wb-contracts/daemon";
import {
  wbDaemonDir,
  wbDaemonManifestPath,
  wbDaemonSocketPath,
} from "@t3tools/wb-core/probeDaemon";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";

const decodeRequest = Schema.decodeUnknownOption(Schema.fromJsonString(WbDaemonRequest));
const encodeResponse = Schema.encodeSync(Schema.fromJsonString(WbDaemonResponse));
const decodeRawId = Schema.decodeUnknownOption(
  Schema.fromJsonString(Schema.Struct({ id: Schema.String })),
);

const TOKEN_BYTES = 32;
// 连接上已有的 daemon 说明它还在跑；超时同样按「在跑」处理，宁可拒绝启动也不误删别人的 socket。
const LIVE_PROBE_TIMEOUT_MS = 500;

export interface WbDaemonOptions {
  readonly home: string;
  readonly daemonVersion: string;
}

export interface WbDaemon {
  readonly manifest: WbDaemonManifest;
  close(): Promise<void>;
}

const rawRequestId = (line: string) => {
  const decoded = decodeRawId(line);
  return Option.isSome(decoded) ? decoded.value.id : "";
};

const tokensMatch = (given: string, expected: string) => {
  const givenBytes = Buffer.from(given, "utf8");
  const expectedBytes = Buffer.from(expected, "utf8");
  return (
    givenBytes.length === expectedBytes.length &&
    NodeCrypto.timingSafeEqual(givenBytes, expectedBytes)
  );
};

const handleLine = (
  line: string,
  context: { readonly token: string; readonly daemonVersion: string },
): string | undefined => {
  if (line.trim() === "") return undefined;
  const request = decodeRequest(line);
  if (Option.isNone(request)) {
    return encodeResponse({ id: rawRequestId(line), error: "invalid request" });
  }
  if (!tokensMatch(request.value.token, context.token)) {
    return encodeResponse({ id: request.value.id, error: "invalid token" });
  }
  const result: WbPingResult = {
    ok: true,
    name: "wb-daemon",
    protocolVersion: WB_DAEMON_PROTOCOL_VERSION,
    daemonVersion: context.daemonVersion,
    capabilities: [],
  };
  return encodeResponse({ id: request.value.id, result });
};

const isSocketServing = (socketPath: string) =>
  new Promise<boolean>((resolve) => {
    const socket = NodeNet.createConnection(socketPath);
    const finish = (serving: boolean) => {
      socket.destroy();
      resolve(serving);
    };
    socket.setTimeout(LIVE_PROBE_TIMEOUT_MS, () => finish(true));
    socket.once("connect", () => finish(true));
    socket.once("error", () => finish(false));
  });

const clearStaleSocket = async (socketPath: string) => {
  let stats: NodeFS.Stats;
  try {
    stats = NodeFS.lstatSync(socketPath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
    throw error;
  }
  if (!stats.isSocket()) {
    throw new Error(`wb-daemon socket path exists and is not a socket: ${socketPath}`);
  }
  if (await isSocketServing(socketPath)) {
    throw new Error(`wb-daemon is already running on ${socketPath}`);
  }
  NodeFS.unlinkSync(socketPath);
};

const writeManifest = (manifestPath: string, manifest: WbDaemonManifest) => {
  // 先写临时文件再 rename，probe 读清单时不会撞上半截 JSON。
  const temporaryPath = `${manifestPath}.${process.pid}.tmp`;
  NodeFS.writeFileSync(temporaryPath, `${JSON.stringify(manifest)}\n`, { mode: 0o600 });
  NodeFS.renameSync(temporaryPath, manifestPath);
  NodeFS.chmodSync(manifestPath, 0o600);
};

const listen = (server: NodeNet.Server, socketPath: string) =>
  new Promise<void>((resolve, reject) => {
    const onError = (error: Error) => reject(error);
    server.once("error", onError);
    server.listen(socketPath, () => {
      server.off("error", onError);
      resolve();
    });
  });

export const startWbDaemon = async (options: WbDaemonOptions): Promise<WbDaemon> => {
  const directory = wbDaemonDir(options.home, NodePath);
  const manifestPath = wbDaemonManifestPath(options.home, NodePath);
  const socketPath = wbDaemonSocketPath(options.home, NodePath);
  NodeFS.mkdirSync(directory, { recursive: true, mode: 0o700 });
  await clearStaleSocket(socketPath);

  const token = NodeCrypto.randomBytes(TOKEN_BYTES).toString("hex");
  const context = { token, daemonVersion: options.daemonVersion };
  const sockets = new Set<NodeNet.Socket>();
  const server = NodeNet.createServer((socket) => {
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
    // 客户端半途断开也会发 error；没有监听会变成进程级未捕获异常。
    socket.on("error", () => socket.destroy());
    let buffered = "";
    socket.on("data", (chunk) => {
      buffered += chunk.toString("utf8");
      for (
        let newline = buffered.indexOf("\n");
        newline >= 0;
        newline = buffered.indexOf("\n")
      ) {
        const line = buffered.slice(0, newline).replace(/\r$/u, "");
        buffered = buffered.slice(newline + 1);
        const response = handleLine(line, context);
        if (response !== undefined) socket.write(`${response}\n`);
      }
    });
  });

  await listen(server, socketPath);
  NodeFS.chmodSync(socketPath, 0o600);
  const manifest: WbDaemonManifest = {
    pid: process.pid,
    token,
    socketPath,
    protocolVersion: WB_DAEMON_PROTOCOL_VERSION,
    daemonVersion: options.daemonVersion,
  };
  try {
    writeManifest(manifestPath, manifest);
  } catch (error) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    NodeFS.rmSync(socketPath, { force: true });
    throw error;
  }

  return {
    manifest,
    close: async () => {
      for (const socket of sockets) socket.destroy();
      await new Promise<void>((resolve) => server.close(() => resolve()));
      NodeFS.rmSync(socketPath, { force: true });
      NodeFS.rmSync(manifestPath, { force: true });
    },
  };
};
