import { OtlpHeadersFromString, OtlpProtocol } from "@cookie-code/shared/observability";
// fork: wb-home -- COOKIE_CODE_HOME 优先于 COOKIE_CODE_HOME。
import { COOKIE_CODE_HOME_ENV } from "@cookie-code/wb-core/home";
import * as Config from "effect/Config";
import * as ConfigProvider from "effect/ConfigProvider";
import * as Option from "effect/Option";

const trimNonEmptyOption = (value: string): Option.Option<string> => {
  const trimmed = value.trim();
  return trimmed.length > 0 ? Option.some(trimmed) : Option.none();
};

export const trimmedString = (name: string) =>
  Config.String(name).pipe(Config.option, Config.map(Option.flatMap(trimNonEmptyOption)));

export const homeDirectoryConfig = (name: string) =>
  Config.all({
    cookieCodeHome: trimmedString(COOKIE_CODE_HOME_ENV),
    upstreamHome: trimmedString(name),
  }).pipe(
    Config.map(({ cookieCodeHome, upstreamHome }) =>
      Option.orElse(cookieCodeHome, () => upstreamHome),
    ),
  );

const optionalBoolean = (name: string) =>
  Config.Boolean(name).pipe(Config.option, Config.map(Option.getOrElse(() => false)));

const commaSeparatedStrings = (name: string) =>
  trimmedString(name).pipe(
    Config.map(
      Option.match({
        onNone: () => [],
        onSome: (value) =>
          value
            .split(",")
            .map((entry) => entry.trim())
            .filter((entry) => entry.length > 0),
      }),
    ),
  );

const compactEnv = (env: Readonly<Record<string, string | undefined>>): Record<string, string> =>
  Object.fromEntries(
    Object.entries(env).filter((entry): entry is [string, string] => entry[1] !== undefined),
  );

export const DesktopConfig = Config.all({
  appDataDirectory: trimmedString("APPDATA"),
  xdgConfigHome: trimmedString("XDG_CONFIG_HOME"),
  xdgDataHome: trimmedString("XDG_DATA_HOME"),
  cookieHome: homeDirectoryConfig("COOKIE_CODE_HOME"),
  devServerUrl: Config.URL("VITE_DEV_SERVER_URL").pipe(Config.option),
  /** Development only: its own profile, so side-by-side dev windows don't share one or its lock. */
  userDataDirectoryOverride: trimmedString("COOKIE_CODE_DESKTOP_USER_DATA_DIR"),
  appUserModelIdOverride: trimmedString("COOKIE_CODE_DESKTOP_APP_USER_MODEL_ID"),
  devRemoteCookieServerEntryPath: trimmedString(
    "COOKIE_CODE_DEV_REMOTE_COOKIE_CODE_SERVER_ENTRY_PATH",
  ),
  configuredBackendPort: Config.Port("COOKIE_CODE_PORT").pipe(Config.option),
  commitHashOverride: trimmedString("COOKIE_CODE_COMMIT_HASH"),
  desktopLanHostOverride: trimmedString("COOKIE_CODE_DESKTOP_LAN_HOST"),
  desktopHttpsEndpointUrls: commaSeparatedStrings("COOKIE_CODE_DESKTOP_HTTPS_ENDPOINTS"),
  otlpTracesUrl: trimmedString("COOKIE_CODE_OTLP_TRACES_URL"),
  otlpMetricsUrl: trimmedString("COOKIE_CODE_OTLP_METRICS_URL"),
  otlpLogsUrl: trimmedString("COOKIE_CODE_OTLP_LOGS_URL"),
  otlpExportIntervalMs: Config.Int("COOKIE_CODE_OTLP_EXPORT_INTERVAL_MS").pipe(
    Config.withDefault(10_000),
  ),
  otlpHeaders: Config.schema(OtlpHeadersFromString, "COOKIE_CODE_OTLP_HEADERS").pipe(Config.option),
  otlpProtocol: Config.schema(OtlpProtocol, "COOKIE_CODE_OTLP_PROTOCOL").pipe(
    Config.withDefault("http/json"),
  ),
  desktopLauncherPath: trimmedString("COOKIE_CODE_DESKTOP_LAUNCHER_PATH"),
  appImagePath: trimmedString("APPIMAGE"),
  disableAutoUpdate: optionalBoolean("COOKIE_CODE_DISABLE_AUTO_UPDATE"),
  mockUpdates: optionalBoolean("COOKIE_CODE_DESKTOP_MOCK_UPDATES"),
  mockUpdateServerPort: Config.Port("COOKIE_CODE_DESKTOP_MOCK_UPDATE_SERVER_PORT").pipe(
    Config.withDefault(3000),
  ),
});

export const layerTest = (env: Readonly<Record<string, string | undefined>>) =>
  ConfigProvider.layer(ConfigProvider.fromEnv({ env: compactEnv(env) }));
