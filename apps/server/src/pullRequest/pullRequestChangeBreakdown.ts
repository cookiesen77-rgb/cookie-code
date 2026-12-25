import type { PullRequestChangeBreakdown } from "@cookie-code/contracts/pullRequest";
import { summarizeChangedFiles } from "@cookie-code/shared/changedFileKind";
import type { ProviderFileStats } from "@cookie-code/source-control-core/server/PullRequestProvider";

export function toChangeBreakdown(stats: ProviderFileStats): PullRequestChangeBreakdown {
  if (stats.truncated) return null;
  return summarizeChangedFiles(stats.files);
}
