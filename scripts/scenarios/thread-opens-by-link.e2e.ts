import { expect } from "e2e";

import { test, WEB } from "./cookie.ts";

test(
  "A seeded thread opens by its link and shows its history",
  WEB,
  async ({ cookie, app, screen }) => {
    const project = await cookie.project("demo");
    const thread = await cookie.thread({
      project,
      title: "Earlier work",
      messages: ["first", "second"],
    });
    await cookie.open(thread);

    await expect(screen.getByText("second fixture turn complete", { exact: false })).toBeVisible();
    await app.screenshot("thread");
  },
);
