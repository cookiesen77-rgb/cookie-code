/// <reference lib="dom" />
import { expect } from "e2e";

import { test, WEB } from "./cookie.ts";

test(
  "Going back once after repeated Cookie Code home clicks returns to the thread",
  WEB,
  async ({ cookie, app, browser, screen }) => {
    const project = await cookie.project("demo");
    const thread = await cookie.thread({ project, title: "First work", messages: ["First start"] });
    await cookie.open(thread);
    await screen.getByText("First start", { exact: true }).waitFor({ timeout: 60_000 });
    const threadPath = await browser.evaluate(() => location.pathname);

    const home = screen.getByRole("link", "Cookie Code home");
    for (let click = 0; click < 4; click++) {
      await home.click();
      await browser.waitForURL(/\/draft\//);
      await browser.locator("[data-draft-project-trigger]").waitFor();
    }

    await browser.back();
    await app.screenshot("after-one-back");
    await expect.poll(() => browser.evaluate(() => location.pathname)).toBe(threadPath);
  },
);
