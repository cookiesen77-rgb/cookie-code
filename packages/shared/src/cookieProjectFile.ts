import * as Exit from "effect/Exit";
import * as Schema from "effect/Schema";

import {
  CookieProjectFile,
  COOKIE_CODE_PROJECT_FILE_SCHEMA_URL,
} from "@cookie-code/contracts/cookieProjectFile";

import { fromLenientJson } from "./schemaJson.ts";

export const CookieProjectFileFromJson = fromLenientJson(CookieProjectFile);

const decodeCookieProjectFile = Schema.decodeExit(CookieProjectFileFromJson);

export function parseCookieProjectFile(contents: string): CookieProjectFile | null {
  const decoded = decodeCookieProjectFile(contents);
  return Exit.isSuccess(decoded) ? decoded.value : null;
}

export function buildCookieProjectFileJsonSchema(): Record<string, unknown> {
  const document = Schema.toJsonSchemaDocument(CookieProjectFile, { onExcessProperty: "error" });
  const jsonSchema: Record<string, unknown> = {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: COOKIE_CODE_PROJECT_FILE_SCHEMA_URL,
    ...document.schema,
  };
  if (document.definitions && Object.keys(document.definitions).length > 0) {
    jsonSchema.$defs = document.definitions;
  }
  return jsonSchema;
}
