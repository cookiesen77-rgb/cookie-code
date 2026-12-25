import { assert, describe, it } from "vite-plus/test";

import { COOKIE_CODE_PIERRE_ICONS } from "./pierre-icons";

describe("Pierre file icons", () => {
  it("ships every custom icon referenced by the extended resolver", () => {
    const customIconNames = new Set(
      [
        ...Object.values(COOKIE_CODE_PIERRE_ICONS.byFileName),
        ...Object.values(COOKIE_CODE_PIERRE_ICONS.byFileExtension),
      ].filter((name) => name.startsWith("cookie-code-")),
    );
    for (const iconName of customIconNames) {
      assert.include(COOKIE_CODE_PIERRE_ICONS.spriteSheet, `id="${iconName}"`);
    }
  });
});
