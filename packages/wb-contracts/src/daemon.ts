import * as Schema from "effect/Schema";

/** 控制面协议版本：请求 / 响应结构不兼容地变化时加一；客户端遇到不同版本按 daemon 不可用处理。 */
export const WB_DAEMON_PROTOCOL_VERSION = 1;

/** daemon 启动时写到 `<home>/wb/daemon.json`，客户端靠它找到 socket 并拿到 token。 */
export const WbDaemonManifest = Schema.Struct({
  pid: Schema.Int,
  token: Schema.NonEmptyString,
  socketPath: Schema.NonEmptyString,
  protocolVersion: Schema.Int,
  daemonVersion: Schema.String,
});
export type WbDaemonManifest = typeof WbDaemonManifest.Type;

/** 控制面一行一个 JSON 请求；token 必须与 daemon.json 里的一致。 */
export const WbDaemonRequest = Schema.Struct({
  id: Schema.NonEmptyString,
  token: Schema.NonEmptyString,
  method: Schema.Literal("ping"),
});
export type WbDaemonRequest = typeof WbDaemonRequest.Type;

export const WbPingResult = Schema.Struct({
  ok: Schema.Literal(true),
  name: Schema.Literal("wb-daemon"),
  protocolVersion: Schema.Int,
  daemonVersion: Schema.String,
  capabilities: Schema.Array(Schema.String),
});
export type WbPingResult = typeof WbPingResult.Type;

export const WbDaemonResponse = Schema.Union([
  Schema.Struct({ id: Schema.String, result: WbPingResult }),
  Schema.Struct({ id: Schema.String, error: Schema.String }),
]);
export type WbDaemonResponse = typeof WbDaemonResponse.Type;
