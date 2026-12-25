import type { APIRoute } from "astro";

import { buildCookieProjectFileJsonSchema } from "@cookie-code/shared/cookieProjectFile";

export const GET: APIRoute = () =>
  new Response(`${JSON.stringify(buildCookieProjectFileJsonSchema(), null, 2)}\n`, {
    headers: { "Content-Type": "application/json" },
  });
