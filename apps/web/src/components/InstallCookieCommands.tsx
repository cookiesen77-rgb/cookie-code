import { CLI_RELEASE_REPOSITORY } from "@cookie-code/shared/cliRelease"; // fork: wb-update
import { T } from "gt-react";
import { cn } from "~/lib/utils";

import { CommandBlock } from "./CommandBlock";

/**
 * Setup steps for another computer: install `cookie-code`, then run `command`. Both installers are shown
 * because the browser showing this is often not the computer being set up.
 */
export function InstallCookieCommands({
  command,
  className,
}: {
  readonly command: string;
  readonly className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      <p className="text-xs text-muted-foreground">macOS, Linux</p>
      <CommandBlock
        command={`curl -fsSL https://raw.githubusercontent.com/${CLI_RELEASE_REPOSITORY}/main/scripts/install.sh | sh`}
      />
      <p className="text-xs text-muted-foreground">Windows (PowerShell)</p>
      <CommandBlock
        command={`irm https://raw.githubusercontent.com/${CLI_RELEASE_REPOSITORY}/main/scripts/install.ps1 | iex`}
      />
      <p className="text-xs text-muted-foreground">
        <T>Then</T>
      </p>
      <CommandBlock command={command} />
      <p className="text-xs text-muted-foreground">
        <T>
          Skip the install if you already have <code className="font-mono">cookie-code</code>. If{" "}
          <code className="font-mono">cookie-code</code> is not found after installing, add the
          folder the installer names to your PATH.
        </T>
      </p>
    </div>
  );
}
