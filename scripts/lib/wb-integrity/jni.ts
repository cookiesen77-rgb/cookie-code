// Kotlin `external fun` 与 C/C++ 里 JNI 导出符号（Java_<包>_<类>_<方法>）的静态比对。

import type { Problem, Skip } from "./model.ts";
import { blankComments, C_LIKE, KOTLIN, lineAt } from "./source-text.ts";

// JNI 规范的名字改写：`/` → `_`，`_` → `_1`，`;` → `_2`，`[` → `_3`，其余非字母数字 → `_0xxxx`。
const mangleJni = (name: string) =>
  [...name]
    .map((char) => {
      if (/[A-Za-z0-9]/.test(char)) return char;
      if (char === "/" || char === ".") return "_";
      if (char === "_") return "_1";
      if (char === ";") return "_2";
      if (char === "[") return "_3";
      return `_0${char.charCodeAt(0).toString(16).padStart(4, "0")}`;
    })
    .join("");

const jniSymbolFor = (binaryClassName: string, method: string) =>
  `Java_${mangleJni(binaryClassName)}_${mangleJni(method)}`;

export interface KotlinExternal {
  // JVM 二进制类名：包名用 `.`，嵌套类用 `$`。undefined 表示位于匿名对象内。
  readonly className: string | undefined;
  readonly method: string;
  readonly line: number;
}

interface KotlinFrame {
  readonly name: string;
  readonly companion: boolean;
  readonly anonymous: boolean;
}

const KOTLIN_TOKEN =
  /external\s+fun\s+([A-Za-z_]\w*)|(?<!::\s*)\b(companion\s+object|object|class|interface)\b(?:\s+([A-Za-z_]\w*))?|\b(fun|val|var|init)\b|[{}()]/g;

export const parseKotlinExternals = (text: string, fileName: string): Array<KotlinExternal> => {
  const clean = blankComments(text, KOTLIN, false);
  const packageName = /^\s*package\s+([\w.]+)/m.exec(clean)?.[1];
  // 字符串已被清空，@file:JvmName 的值要从原文读。
  const facade =
    /@file\s*:\s*JvmName\(\s*"([^"]+)"\s*\)/.exec(text)?.[1] ??
    `${fileName[0]!.toUpperCase()}${fileName.slice(1).replace(/\.kt$/, "")}Kt`;
  const qualify = (simpleName: string) =>
    packageName ? `${packageName}.${simpleName}` : simpleName;
  const externals: Array<KotlinExternal> = [];
  const stack: Array<KotlinFrame | undefined> = [];
  let pending: (KotlinFrame & { readonly parenDepth: number }) | undefined;
  let parenDepth = 0;
  for (const match of clean.matchAll(KOTLIN_TOKEN)) {
    const token = match[0];
    if (match[1] !== undefined) {
      const frames = stack.filter((frame) => frame !== undefined);
      const lineStart = clean.lastIndexOf("\n", match.index) + 1;
      // 同一行修饰符 + 紧邻上方只有注解的行里找 @JvmStatic。
      let modifiers = clean.slice(lineStart, match.index);
      let cursor = lineStart - 1;
      while (cursor > 0) {
        const previousStart = clean.lastIndexOf("\n", cursor - 1) + 1;
        const previousLine = clean.slice(previousStart, cursor).trim();
        if (!/^(@[\w.:]+(\([^)]*\))?\s*)+$/.test(previousLine)) break;
        modifiers = `${previousLine} ${modifiers}`;
        cursor = previousStart - 1;
      }
      const innermost = frames.at(-1);
      const chain =
        innermost?.companion && /@JvmStatic\b/.test(modifiers) ? frames.slice(0, -1) : frames;
      externals.push({
        className: frames.some((frame) => frame.anonymous)
          ? undefined
          : qualify(chain.length === 0 ? facade : chain.map((frame) => frame.name).join("$")),
        method: match[1],
        line: lineAt(clean, match.index),
      });
    } else if (match[2] !== undefined) {
      const companion = match[2].startsWith("companion");
      pending = {
        name: match[3] ?? (companion ? "Companion" : "<anonymous>"),
        companion,
        anonymous: match[3] === undefined && !companion,
        parenDepth,
      };
    } else if (match[4] !== undefined) {
      if (pending?.parenDepth === parenDepth) pending = undefined;
    } else if (token === "(") parenDepth++;
    else if (token === ")") parenDepth--;
    else if (token === "{") {
      stack.push(pending?.parenDepth === parenDepth ? pending : undefined);
      pending = undefined;
    } else if (token === "}") stack.pop();
  }
  return externals;
};

// 只取导出的定义 / 声明；带 `__<签名>` 的重载后缀去掉后再比。
export const parseJniExports = (text: string) =>
  [...blankComments(text, C_LIKE, false).matchAll(/\bJava_[A-Za-z0-9_]+(?=\s*\()/g)].map(
    (match) => ({
      symbol: match[0].replace(/__.*$/, ""),
      line: lineAt(text, match.index),
    }),
  );

// 模块根：apps/mobile-nitro/Modules/<X>、apps/mobile/modules/<x>，其余按 android/ 之前的目录。
const moduleOf = (relative: string) =>
  /^(apps\/mobile-nitro\/Modules\/[^/]+|apps\/mobile\/modules\/[^/]+)\//.exec(relative)?.[1] ??
  relative.split("/android/")[0]!;

export const checkJniConsistency = (
  externals: ReadonlyArray<KotlinExternal & { readonly file: string }>,
  exports: ReadonlyArray<{ readonly symbol: string; readonly file: string; readonly line: number }>,
) => {
  const problems: Array<Problem> = [];
  const skips: Array<Skip> = [];
  const exported = new Set(exports.map((entry) => entry.symbol));
  const modulesWithExports = new Set(exports.map((entry) => moduleOf(entry.file)));
  const expected = new Set<string>();
  for (const external of externals) {
    const location = `${external.file}:${external.line}`;
    if (external.className === undefined) {
      skips.push({ reason: "anonymous-kotlin-class", location, detail: external.method });
      continue;
    }
    const symbol = jniSymbolFor(external.className, external.method);
    expected.add(symbol);
    if (exported.has(symbol)) continue;
    const classPrefix = `Java_${mangleJni(external.className)}_`;
    if (
      modulesWithExports.has(moduleOf(external.file)) ||
      exports.some((entry) => entry.symbol.startsWith(classPrefix))
    ) {
      problems.push({
        kind: "jni-export-missing",
        location,
        detail: `${external.className}.${external.method} 需要 JNI 导出 ${symbol}`,
      });
    } else {
      skips.push({ reason: "no-jni-exports-in-module", location, detail: symbol });
    }
  }
  for (const entry of exports) {
    if (expected.has(entry.symbol)) continue;
    problems.push({
      kind: "jni-export-orphan",
      location: `${entry.file}:${entry.line}`,
      detail: `${entry.symbol} 没有对应的 Kotlin external fun（包名 / 类名改了？）`,
    });
  }
  return { problems, skips, expectedCount: expected.size };
};
