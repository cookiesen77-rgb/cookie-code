import { AgentFeedbackKind, AgentFeedbackTrace } from "@cookie-code/contracts/agentFeedback";
import { resolveCookieMcpToolId } from "@cookie-code/shared/cookieMcpToolPresentation";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Struct from "effect/Struct";

// Code points, as the scrubber caps them, so a valid input stays a valid report after redaction.
const FeedbackText = Schema.String.check(Schema.isMaxCodePoints(300));

/** Turns the outline of a requested report covers at least. */
export const FEEDBACK_TRACE_TURNS = 5;

const reportFields = {
  kind: AgentFeedbackKind,
  subject: Schema.String.annotate({
    description: "Cookie tool name, `cookie-code` command, or `general`.",
  }),
  expected: FeedbackText,
  actual: FeedbackText,
  workaround: FeedbackText.annotate({ description: "What you did instead, or empty." }),
  // Annotate before the default: an annotation after it never reaches the JSON schema.
  userRequested: Schema.Boolean.annotate({ description: "The user asked for this report." }).pipe(
    Schema.withDecodingDefaultKey(Effect.succeed(false)),
  ),
};

export const FeedbackInput = Schema.Struct({
  ...reportFields,
  turns: Schema.Int.check(Schema.isGreaterThanOrEqualTo(1))
    .annotate({
      description: "How many recent turns, counting this one, the problem spans.",
    })
    .pipe(Schema.withDecodingDefaultKey(Effect.succeed(1))),
});

export const FeedbackTrace = AgentFeedbackTrace;
export type FeedbackTrace = AgentFeedbackTrace;

const storedFields = {
  id: Schema.String,
  threadId: Schema.NullOr(Schema.String),
  createdAt: Schema.String,
  source: Schema.Literals(["mcp", "cli"]),
  sent: Schema.Boolean,
};

export const FeedbackReport = Schema.Struct({
  ...reportFields,
  ...storedFields,
  trace: Schema.NullOr(FeedbackTrace),
});

export const automaticFeedbackNote = (sent: boolean) =>
  sent
    ? "Queued metadata for delivery, including kind and subject. The report text (expected, actual, workaround), threadId, id and createdAt stayed local. No conversation was sent."
    : "Saved locally. Nothing was sent.";

/** The local report and delivery status for automatic feedback. */
export const FeedbackSubmitResult = Schema.Struct({
  ...reportFields,
  ...storedFields,
  note: Schema.optionalKey(Schema.String),
  trace: Schema.NullOr(FeedbackTrace.mapFields(Struct.omit(["entries"]))),
});

export const FEEDBACK_AWAITING_APPROVAL_NOTE =
  "The user sees this report in a card and chooses there whether to send it and whether to include the conversation. Nothing is sent until they do, and you will not learn their choice. Do not wait for it or send it another way. Call again only if the user asks to change it; that shows a new card.";

/** What `cookie__feedback` answers for a requested report: shown to the user, not yet sent. */
export const FeedbackAwaitingApproval = Schema.Struct({
  status: Schema.Literal("awaiting_approval"),
  note: Schema.String,
});
export type FeedbackAwaitingApproval = typeof FeedbackAwaitingApproval.Type;

export const FEEDBACK_OFF_MESSAGE =
  "Agent feedback is off. Turn it on in Cookie Code under Settings > Maintenance, then try again.";

export class FeedbackOffError extends Schema.TaggedError<FeedbackOffError>()(
  "FeedbackOffError",
  {},
) {
  override get message() {
    return FEEDBACK_OFF_MESSAGE;
  }
}

export type FeedbackSource = "mcp" | "cli";

// Requested reports count when their card is shown, unprompted ones when stored.
export const MAX_REPORTS_PER_TURN = 3;
// Reports from no turn, such as `cookie-code feedback`, have no turn to count in.
export const MAX_REPORTS_OUTSIDE_TURNS_PER_HOUR = 10;

// One machine sends a problem (a subject and the failed call it follows) once in this long, so a
// day's reports of a problem count machines. Repeats are kept here and not sent.
export const REPEAT_REPORT_WINDOW_HOURS = 24;

export class FeedbackLimitError extends Schema.TaggedError<FeedbackLimitError>()(
  "FeedbackLimitError",
  { scope: Schema.Literals(["turn", "hour", "cards"]) },
) {
  override get message() {
    switch (this.scope) {
      case "turn":
        return `This turn already sent ${MAX_REPORTS_PER_TURN} agent feedback reports; nothing was sent.`;
      case "cards":
        return `This turn already showed the user ${MAX_REPORTS_PER_TURN} agent feedback reports to approve; nothing was shown.`;
      case "hour":
        return `This machine already sent ${MAX_REPORTS_OUTSIDE_TURNS_PER_HOUR} agent feedback reports outside a turn in the last hour; nothing was sent.`;
    }
  }
}

export class FeedbackNotRequestedError extends Schema.TaggedError<FeedbackNotRequestedError>()(
  "FeedbackNotRequestedError",
  { source: Schema.Literals(["mcp", "cli"]) },
) {
  override get message() {
    return this.source === "cli"
      ? "Agent feedback is set to When I ask: ask your agent in a thread to send it, so you can approve what is sent."
      : "Agent feedback is set to When I ask: send a report only when the user asks for one.";
  }
}

export class FeedbackStorageError extends Schema.TaggedError<FeedbackStorageError>()(
  "FeedbackStorageError",
  { cause: Schema.Defect() },
) {
  override get message() {
    return "Could not save agent feedback.";
  }
}

/** The MCP client label `cookie-code feedback` signs in with, so its reports count as `cli`. */
export const FEEDBACK_CLI_CLIENT_LABEL = "cookie-code feedback cli";

/** Listed `cookie-code` command paths a report may name. */
const COOKIE_CODE_CLI_COMMANDS: ReadonlyArray<string> = [
  "cookie-code",
  "cookie-code help",
  "cookie-code serve",
  "cookie-code app",
  "cookie-code pair",
  "cookie-code auth",
  "cookie-code auth connect-device",
  "cookie-code auth connect-device approve",
  "cookie-code auth connect-device list",
  "cookie-code auth connect-device revoke",
  "cookie-code auth pairing",
  "cookie-code auth pairing create",
  "cookie-code auth pairing list",
  "cookie-code auth pairing revoke",
  "cookie-code auth session",
  "cookie-code auth session issue",
  "cookie-code auth session list",
  "cookie-code auth session revoke",
  "cookie-code environment",
  "cookie-code environment name",
  "cookie-code environment link",
  "cookie-code environment list",
  "cookie-code environment unlink",
  "cookie-code mcp",
  "cookie-code mcp url",
  "cookie-code browser",
  "cookie-code browser open",
  "cookie-code browser setup",
  "cookie-code project",
  "cookie-code project add",
  "cookie-code project remove",
  "cookie-code project rename",
  "cookie-code thread",
  "cookie-code thread list",
  "cookie-code thread start",
  "cookie-code thread send",
  "cookie-code thread show",
  "cookie-code thread configure",
  "cookie-code thread settle",
  "cookie-code thread unsettle",
  "cookie-code usage",
  "cookie-code usage limits",
  "cookie-code usage tokens",
  "cookie-code usage cost",
  "cookie-code feedback",
  "cookie-code feedback list",
  "cookie-code workflow",
  "cookie-code workflow start",
  "cookie-code workflow list",
  "cookie-code workflow show",
  "cookie-code workflow resume",
  "cookie-code workflow cancel",
  "cookie-code workflow signal",
  "cookie-code workflow withdraw",
  "cookie-code workflow questions",
  "cookie-code workflow hooks",
  "cookie-code workflow store",
  "cookie-code workflow store list",
  "cookie-code workflow store set",
  "cookie-code workflow store delete",
  "cookie-code up",
  "cookie-code status",
  "cookie-code service",
  "cookie-code service install",
  "cookie-code service restart",
  "cookie-code service uninstall",
  "cookie-code service status",
  "cookie-code service protect",
  "cookie-code update",
  "cookie-code install",
  "cookie-code uninstall",
  "cookie-code theme",
  "cookie-code theme set",
  "cookie-code theme clear",
  "cookie-code theme show",
  "cookie-code trace",
  "cookie-code trace summary",
  "cookie-code doctor",
  "cookie-code policy",
  "cookie-code policy show",
  "cookie-code policy check",
  "cookie-code policy templates",
  "cookie-code policy settings",
  "cookie-code policy sign",
  "cookie-code triage",
  "cookie-code connect",
  "cookie-code connect link",
  "cookie-code connect login",
  "cookie-code connect logout",
  "cookie-code connect publish",
  "cookie-code connect request",
  "cookie-code connect request status",
  "cookie-code connect request cancel",
  "cookie-code connect status",
  "cookie-code connect unlink",
];

export type FeedbackInput = typeof FeedbackInput.Type;
export type FeedbackReport = typeof FeedbackReport.Type;

// The shared resolver knows the presented tools; the prefix covers the rest, such as these.
// Codex also registers `cookie-code-direct` for Cookie tools it keeps out of Code Mode.
const COOKIE_CODE_PREFIX = /^(?:mcp[-_]{1,2})?cookie[-_]?code(?:[-_]direct)?(?:_{1,2}|[.:/])/iu;

/** The bare name of a registered Cookie tool however a provider prefixed it, else undefined. */
export const resolveCookieToolName = (name: string, toolNames: ReadonlyArray<string>) => {
  const tool = resolveCookieMcpToolId(name) ?? name.replace(COOKIE_CODE_PREFIX, "");
  if (toolNames.includes(tool)) return tool;
  // OpenCode 2 prefixes tools with `cookie-code-<thread>_`, underscores and all: the longest name wins.
  if (!/^cookie-code-/iu.test(name)) return undefined;
  return toolNames
    .filter((candidate) => name.endsWith(`_${candidate}`))
    .toSorted((a, b) => b.length - a.length)[0];
};

/**
 * The stored subject: a Cookie tool, a `cookie-code` command, or `general` for anything else. An agent names
 * what it had trouble with, such as a bundled CLI; refusing that loses the report, and storing it
 * would send its free text.
 */
export const resolveFeedbackSubject = (value: string, toolNames: ReadonlyArray<string>) => {
  const subject = value.trim();
  if (COOKIE_CODE_CLI_COMMANDS.includes(subject)) return subject;
  return resolveCookieToolName(subject, toolNames) ?? "general";
};
