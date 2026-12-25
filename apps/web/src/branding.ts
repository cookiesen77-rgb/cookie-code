import type { DesktopAppBranding } from "@cookie-code/contracts/ipc";
import { CLI_RELEASES_PAGE_URL } from "@cookie-code/shared/cliRelease";
import {
  formatAppDisplayName,
  resolveHostedAppChannelLabel,
  resolveWebAppStageLabel,
} from "./branding.logic";

function readInjectedDesktopAppBranding(): DesktopAppBranding | null {
  if (typeof window === "undefined") {
    return null;
  }

  return window.desktopBridge?.getAppBranding() ?? null;
}

const injectedDesktopAppBranding = readInjectedDesktopAppBranding();
const hostedAppChannel = import.meta.env.VITE_HOSTED_APP_CHANNEL?.trim().toLowerCase();

export const HOSTED_APP_CHANNEL =
  hostedAppChannel === "latest" || hostedAppChannel === "nightly" ? hostedAppChannel : null;
export const HOSTED_APP_CHANNEL_LABEL = resolveHostedAppChannelLabel(HOSTED_APP_CHANNEL);
// fork: wb-identity -- 产品名 Cookie Code。
export const APP_BASE_NAME = injectedDesktopAppBranding?.baseName ?? "Cookie Code";
export const APP_STAGE_LABEL =
  injectedDesktopAppBranding?.stageLabel ??
  resolveWebAppStageLabel({
    hostedAppChannel: HOSTED_APP_CHANNEL,
    development: import.meta.env.DEV,
  });
export const APP_DISPLAY_NAME =
  injectedDesktopAppBranding?.displayName ??
  formatAppDisplayName({ baseName: APP_BASE_NAME, stageLabel: APP_STAGE_LABEL });
export const APP_VERSION = import.meta.env.APP_VERSION || "0.0.0";
// fork: wb-update -- 下载页与移动端都落本仓库 releases。
export const DESKTOP_DOWNLOAD_URL = `${CLI_RELEASES_PAGE_URL}/latest`;
// Redirects to the App Store or Google Play to match the phone that opens it.
export const MOBILE_APP_URL = CLI_RELEASES_PAGE_URL;
