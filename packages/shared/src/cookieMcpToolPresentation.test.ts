import { describe, expect, it } from "vite-plus/test";

import {
  COOKIE_CODE_MCP_TOOL_NAMES,
  resolveCookieMcpSummaryAction,
  resolveCookieMcpToolPresentation,
} from "./cookieMcpToolPresentation.ts";

describe("resolveCookieMcpToolPresentation", () => {
  it("recognizes every Cookie tool across provider prefixes and completion suffixes", () => {
    for (const tool of COOKIE_CODE_MCP_TOOL_NAMES) {
      const presentation = resolveCookieMcpToolPresentation(tool);
      for (const prefix of [
        "mcp__cookie-code__",
        "mcp__cookie_code__",
        "mcp__cookieCode__",
        "Cookie-code.",
        "cookie-code.",
        "cookie-code-direct.",
        "mcp__cookie_code_direct__",
        "cookie_code/",
        "cookie-code:",
        "mcp_cookie-code_",
        "Cookie Code ",
        "cookie-code · ",
      ]) {
        expect(resolveCookieMcpToolPresentation(`${prefix}${tool} completed`), tool).toEqual(
          presentation,
        );
      }
      expect(resolveCookieMcpToolPresentation(`mcp__another-server__${tool}`), tool).toBeNull();
    }
  });
});

describe("resolveCookieMcpSummaryAction", () => {
  it("summarizes an action tool by the action each call ran", () => {
    expect(
      resolveCookieMcpSummaryAction("mcp__cookie-code__cookie__queue", { action: "list" }),
    ).toBe("queue-list");
    expect(resolveCookieMcpSummaryAction("cookie__queue", { action: "edit" })).toBe("queue-edit");
    expect(resolveCookieMcpSummaryAction("cookie__thread_transfer", { action: "status" })).toBe(
      "thread-transfers",
    );
    expect(resolveCookieMcpSummaryAction("cookie__thread_configure", {})).toBe(
      "thread-configuration",
    );
    expect(
      resolveCookieMcpSummaryAction("cookie__thread_configure", {
        toolName: "cookie__thread_configure",
        args: { modelSelection: { provider: "codex", model: "gpt-5" } },
      }),
    ).toBe("thread-configure");
    expect(resolveCookieMcpSummaryAction("schedule_task", { scheduledTaskId: "task-1" })).toBe(
      "schedule-update",
    );
    expect(resolveCookieMcpSummaryAction("delegate_task", { task: "x" })).toBe("delegate");
  });
});
