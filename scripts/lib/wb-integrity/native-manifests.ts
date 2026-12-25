// 原生构建清单（CMake / podspec / Package.swift）里路径引用的纯解析，不碰文件系统。

import type { SkipReason } from "./model.ts";
import { blankComments, C_LIKE, endOfExpression, lineAt, RUBY, skipString } from "./source-text.ts";

interface CMakeArgument {
  readonly value: string;
}

interface CMakeCommand {
  readonly name: string;
  readonly args: ReadonlyArray<CMakeArgument>;
  readonly line: number;
}

export const parseCMakeCommands = (text: string): Array<CMakeCommand> => {
  const commands: Array<CMakeCommand> = [];
  const identifier = /[A-Za-z_][A-Za-z0-9_]*/y;
  let index = 0;
  let line = 1;
  const advance = (to: number) => {
    for (; index < to; index++) if (text.charCodeAt(index) === 10) line++;
  };
  const skipComment = () => {
    const bracket = /#\[(=*)\[/y;
    bracket.lastIndex = index;
    const open = bracket.exec(text);
    const close = open ? `]${open[1]}]` : "\n";
    const end = text.indexOf(close, index);
    advance(end === -1 ? text.length : open ? end + close.length : end);
  };
  while (index < text.length) {
    if (text[index] === "#") {
      skipComment();
      continue;
    }
    identifier.lastIndex = index;
    const match = identifier.exec(text);
    if (!match) {
      advance(index + 1);
      continue;
    }
    const commandLine = line;
    advance(index + match[0].length);
    while (text[index] === " " || text[index] === "\t") advance(index + 1);
    if (text[index] !== "(") continue;
    advance(index + 1);
    const args: Array<CMakeArgument> = [];
    let depth = 1;
    while (index < text.length && depth > 0) {
      const char = text[index]!;
      if (/\s/.test(char)) advance(index + 1);
      else if (char === "#") skipComment();
      else if (char === "(") {
        depth++;
        advance(index + 1);
      } else if (char === ")") {
        depth--;
        advance(index + 1);
      } else if (char === '"') {
        let cursor = index + 1;
        let value = "";
        while (cursor < text.length && text[cursor] !== '"') {
          if (text[cursor] === "\\") {
            value += text[cursor + 1] ?? "";
            cursor += 2;
          } else value += text[cursor++];
        }
        advance(cursor + 1);
        args.push({ value });
      } else {
        let cursor = index;
        while (cursor < text.length && !/[\s()"#]/.test(text[cursor]!)) cursor++;
        args.push({ value: text.slice(index, cursor) });
        advance(cursor);
      }
    }
    commands.push({ name: match[0].toLowerCase(), args, line: commandLine });
  }
  return commands;
};

// 展开 ${VAR}（支持嵌套）；遇到未知变量、$ENV{} 或生成器表达式返回 undefined。
export const expandCMake = (value: string, vars: ReadonlyMap<string, string>) => {
  let current = value;
  for (let guard = 0; guard < 16; guard++) {
    if (/\$(ENV|CACHE)\{|\$</.test(current)) return undefined;
    let unknown = false;
    const next = current.replace(/\$\{([A-Za-z0-9_.+-]+)\}/g, (_, name: string) => {
      const resolved = vars.get(name);
      if (resolved === undefined) unknown = true;
      return resolved ?? "";
    });
    if (unknown) return undefined;
    if (next === current) return current.includes("${") ? undefined : current;
    current = next;
  }
  return undefined;
};

export const CMAKE_PATH_COMMANDS = new Set([
  "add_executable",
  "add_library",
  "add_subdirectory",
  "include",
  "include_directories",
  "set_target_properties",
  "target_include_directories",
  "target_precompile_headers",
  "target_sources",
]);
const NATIVE_FILE_EXTENSION = /\.(a|c|cc|cmake|cpp|cxx|h|hh|hpp|inc|kt|m|mm|s|so|swift)$/i;
export const looksLikeCMakePath = (raw: string) =>
  !raw.startsWith("-") &&
  !raw.includes("::") &&
  !raw.includes("=") &&
  (raw.includes("/") || NATIVE_FILE_EXTENSION.test(raw));

const PODSPEC_PATH_ATTRIBUTE =
  /\b\w+\.(source_files|public_header_files|private_header_files|project_header_files|exclude_files|resources?|resource_bundles?|preserve_paths?|vendored_frameworks?|vendored_librar(?:y|ies)|module_map)\s*=\s*/g;
const RUBY_STRING = /(["'])((?:(?!\1).)*)\1/g;

interface PodspecPattern {
  readonly pattern: string;
  readonly line: number;
}

export const parsePodspecPatterns = (text: string) => {
  const clean = blankComments(text, RUBY, true);
  const patterns: Array<PodspecPattern> = [];
  const unresolved: Array<PodspecPattern> = [];
  for (const match of clean.matchAll(PODSPEC_PATH_ATTRIBUTE)) {
    const start = match.index + match[0].length;
    const end = endOfExpression(clean, start, (before) => ",\\+".includes(before));
    const line = lineAt(clean, match.index);
    let value = clean.slice(start, end);
    // resource_bundles 是 { 'Bundle' => [...] }，键是包名不是路径。
    if (match[1]!.startsWith("resource_bundle")) value = value.replace(/(["'])[^"']*\1\s*=>/g, "");
    const residue = value.replace(RUBY_STRING, "").replace(/=>|[\s,[\]{}]/g, "");
    if (residue.length > 0) {
      unresolved.push({ pattern: value.trim(), line });
      continue;
    }
    for (const literal of value.matchAll(RUBY_STRING)) {
      const pattern = literal[2]!;
      (pattern.includes("#{") ? unresolved : patterns).push({ pattern, line });
    }
  }
  // HEADER_SEARCH_PATHS 等 xcconfig 值里的 ${PODS_TARGET_SRCROOT}/<dir>。
  for (const match of clean.matchAll(/\$[({]PODS_TARGET_SRCROOT[)}]\/([^"'\s)]+)/g)) {
    patterns.push({ pattern: match[1]!, line: lineAt(clean, match.index) });
  }
  return { patterns, unresolved };
};

export const splitGlob = (pattern: string) => {
  const segments = pattern.split("/");
  const firstGlob = segments.findIndex((segment) => /[*?[{]/.test(segment));
  return firstGlob === -1
    ? { prefix: pattern, glob: undefined }
    : { prefix: segments.slice(0, firstGlob).join("/"), glob: segments.slice(firstGlob).join("/") };
};

// Package.swift 是 Swift 代码。这里只求值清单里常见的子集：字符串字面量（含 \(常量) 插值）、
// 数组字面量、`+` 拼接、引用顶层 `let` 常量、`.filter(exists)`（标记为可选）。
// 其余（函数调用、闭包、三元式）记为无法求值，不影响同一表达式里可求值的部分。
type SwiftItem =
  | { readonly kind: "value"; readonly value: string; readonly optional: boolean }
  | { readonly kind: "unresolved"; readonly text: string };

interface SwiftToken {
  readonly kind: "string" | "identifier" | "punct";
  readonly text: string;
}

const tokenizeSwift = (text: string): Array<SwiftToken> => {
  const tokens: Array<SwiftToken> = [];
  let index = 0;
  while (index < text.length) {
    const char = text[index]!;
    if (/\s/.test(char)) index++;
    else if (char === '"') {
      const end = skipString(text, index);
      tokens.push({ kind: "string", text: text.slice(index, end) });
      index = end;
    } else if (/[A-Za-z_$]/.test(char)) {
      const match = /[A-Za-z_$][A-Za-z0-9_]*/y;
      match.lastIndex = index;
      const word = match.exec(text)![0];
      tokens.push({ kind: "identifier", text: word });
      index += word.length;
    } else {
      tokens.push({ kind: "punct", text: char });
      index++;
    }
  }
  return tokens;
};

const evaluateSwift = (
  expression: string,
  lookup: (name: string) => ReadonlyArray<SwiftItem> | undefined,
): Array<SwiftItem> => {
  const tokens = tokenizeSwift(expression);
  let position = 0;
  const peek = (offset = 0) => tokens[position + offset];
  const isPunct = (text: string, offset = 0) =>
    peek(offset)?.kind === "punct" && peek(offset)?.text === text;
  // 跳过一组配对括号，返回括号内的 token 文本。
  const skipBalanced = () => {
    const open = peek()!.text;
    const close = open === "(" ? ")" : open === "[" ? "]" : "}";
    const start = position;
    let depth = 0;
    do {
      const token = tokens[position++]!;
      if (token.kind === "punct" && token.text === open) depth++;
      if (token.kind === "punct" && token.text === close) depth--;
    } while (depth > 0 && position < tokens.length);
    return tokens
      .slice(start + 1, position - 1)
      .map((token) => token.text)
      .join("");
  };
  const unresolved = (text: string): Array<SwiftItem> => [{ kind: "unresolved", text }];
  const stringValue = (literal: string): Array<SwiftItem> => {
    if (literal.startsWith('"""')) return unresolved(literal);
    let value = "";
    const body = literal.slice(1, -1);
    for (let index = 0; index < body.length; index++) {
      if (body[index] !== "\\") {
        value += body[index];
        continue;
      }
      if (body[index + 1] !== "(") {
        value += body[++index] ?? "";
        continue;
      }
      const close = body.indexOf(")", index);
      const resolved = lookup(body.slice(index + 2, close).trim());
      const only = resolved?.length === 1 ? resolved[0] : undefined;
      if (only?.kind !== "value" || only.optional) return unresolved(literal);
      value += only.value;
      index = close;
    }
    return [{ kind: "value", value, optional: false }];
  };
  const primary = (): Array<SwiftItem> => {
    const token = peek();
    if (token === undefined) return [];
    if (token.kind === "string") {
      position++;
      return stringValue(token.text);
    }
    if (isPunct("[")) {
      position++;
      const items: Array<SwiftItem> = [];
      while (position < tokens.length && !isPunct("]")) {
        if (isPunct(",")) position++;
        else items.push(...sum());
      }
      position++;
      return items;
    }
    if (token.kind === "identifier") {
      position++;
      if (isPunct("(")) return unresolved(`${token.text}(${skipBalanced()})`);
      return lookup(token.text)?.slice() ?? unresolved(token.text);
    }
    if (isPunct("(") || isPunct("{")) return unresolved(skipBalanced());
    position++;
    return unresolved(token.text);
  };
  const postfix = (): Array<SwiftItem> => {
    let items = primary();
    while (isPunct(".") && peek(1)?.kind === "identifier") {
      const method = peek(1)!.text;
      position += 2;
      const argument = isPunct("(") || isPunct("{") ? skipBalanced() : "";
      items =
        method === "filter" && argument === "exists"
          ? items.map((item) => (item.kind === "value" ? { ...item, optional: true } : item))
          : unresolved(`.${method}(${argument})`);
    }
    return items;
  };
  const sum = (): Array<SwiftItem> => {
    const items = postfix();
    while (isPunct("+")) {
      position++;
      items.push(...postfix());
    }
    // 三元式等其余语法：吞掉剩下的 token，整体记为无法求值。
    if (position < tokens.length && !isPunct(",") && !isPunct("]")) {
      const rest = tokens
        .slice(position)
        .map((token) => token.text)
        .join("");
      position = tokens.length;
      return unresolved(rest);
    }
    return items;
  };
  return sum();
};

const swiftContinues = (before: string, after: string) =>
  "+=,([{".includes(before) || "+.?:".includes(after);

const SWIFT_TARGET_LABELS = new Set([
  "path",
  "sources",
  "exclude",
  "publicHeadersPath",
  "resources",
  "dependencies",
  "cSettings",
  "cxxSettings",
]);

// 解析调用参数：顶层逗号分隔的 `label: value`。
const swiftArguments = (body: string, bodyOffset: number) => {
  const args: Array<{ readonly label: string; readonly value: string; readonly offset: number }> =
    [];
  let start = 0;
  let depth = 0;
  const flush = (end: number) => {
    const piece = body.slice(start, end);
    const labelled = /^\s*([A-Za-z_]\w*)\s*:/.exec(piece);
    if (labelled) {
      args.push({
        label: labelled[1]!,
        value: piece.slice(labelled[0].length),
        offset: bodyOffset + start + labelled[0].length,
      });
    }
    start = end + 1;
  };
  for (let index = 0; index < body.length; index++) {
    const char = body[index]!;
    if (char === '"') index = skipString(body, index) - 1;
    else if ("([{".includes(char)) depth++;
    else if (")]}".includes(char)) depth--;
    else if (char === "," && depth === 0) flush(index);
  }
  flush(body.length);
  return args;
};

interface SwiftManifestRef {
  readonly line: number;
  readonly raw: string;
  // 相对 Package.swift 所在目录。
  readonly relativePath: string;
}

export const parseSwiftPackage = (text: string) => {
  const clean = blankComments(text, C_LIKE, true);
  const constants = new Map<string, string>();
  for (const match of clean.matchAll(/^[ \t]*let\s+(\w+)\s*(?::[^=\n]+)?=\s*/gm)) {
    const start = match.index + match[0].length;
    constants.set(match[1]!, clean.slice(start, endOfExpression(clean, start, swiftContinues)));
  }
  const memo = new Map<string, ReadonlyArray<SwiftItem> | undefined>();
  const lookup = (name: string): ReadonlyArray<SwiftItem> | undefined => {
    if (memo.has(name)) return memo.get(name);
    const expression = constants.get(name);
    memo.set(name, undefined);
    const items = expression === undefined ? undefined : evaluateSwift(expression, lookup);
    memo.set(name, items);
    return items;
  };

  const refs: Array<SwiftManifestRef> = [];
  const skips: Array<{
    readonly reason: SkipReason;
    readonly line: number;
    readonly detail: string;
  }> = [];
  const collect = (items: ReadonlyArray<SwiftItem>, base: string, line: number) => {
    for (const item of items) {
      if (item.kind === "unresolved") {
        skips.push({ reason: "unresolved-expression", line, detail: item.text });
      } else if (item.optional) {
        skips.push({ reason: "optional-path", line, detail: item.value });
      } else {
        const relativePath = base === "." ? item.value : `${base}/${item.value}`;
        refs.push({ line, raw: item.value, relativePath });
      }
    }
  };

  for (const match of clean.matchAll(/\.package\s*\(\s*path\s*:/g)) {
    skips.push({
      reason: "relocated-package",
      line: lineAt(clean, match.index),
      detail: ".package(path:)",
    });
  }
  for (const match of clean.matchAll(/\.(binaryTarget|target|testTarget|executableTarget)\s*\(/g)) {
    const bodyStart = match.index + match[0].length;
    const body = clean.slice(
      bodyStart,
      endOfExpression(clean, bodyStart, () => true),
    );
    const args = swiftArguments(body, bodyStart);
    // 依赖里的 `.target(name:)` 只是引用，不是声明。
    if (!args.some((argument) => SWIFT_TARGET_LABELS.has(argument.label))) continue;
    const argument = (label: string) => args.find((candidate) => candidate.label === label);
    const line = lineAt(clean, match.index);
    const pathArgument = argument("path");
    const name = evaluateSwift(argument("name")?.value ?? "", lookup);
    const pathItems = pathArgument
      ? evaluateSwift(pathArgument.value, lookup)
      : name.length === 1 && name[0]!.kind === "value"
        ? [{ ...name[0]!, value: `Sources/${name[0]!.value}` }]
        : name;
    const base = pathItems.length === 1 ? pathItems[0]! : undefined;
    if (base?.kind !== "value" || base.optional) {
      collect(pathItems, ".", line);
      continue;
    }
    collect([base], ".", line);
    for (const label of ["sources", "exclude", "publicHeadersPath"]) {
      const labelled = argument(label);
      if (labelled) {
        collect(evaluateSwift(labelled.value, lookup), base.value, lineAt(clean, labelled.offset));
      }
    }
    // resources: [.copy("x"), .process(y)]；cSettings / cxxSettings 里的 .headerSearchPath(x)，
    // 包括引用常量（let lexerSettings = [...]）与 `paths.map { .headerSearchPath($0) }` 两种写法。
    for (const label of ["resources", "cSettings", "cxxSettings"]) {
      const labelled = argument(label);
      if (!labelled) continue;
      const settingsLine = lineAt(clean, labelled.offset);
      const sources = [
        labelled.value,
        ...[...labelled.value.matchAll(/\b[A-Za-z_]\w*\b/g)]
          .map((word) => constants.get(word[0]))
          .filter((expression) => expression !== undefined),
      ];
      for (const source of sources) {
        for (const call of source.matchAll(
          /\.(?:copy|process|embedInCode|headerSearchPath)\(\s*((?:"(?:[^"\\]|\\.)*"|[A-Za-z_]\w*))\s*[,)]/g,
        )) {
          collect(evaluateSwift(call[1]!, lookup), base.value, settingsLine);
        }
        for (const mapped of source.matchAll(/(\w+)\.map\s*\{\s*\.headerSearchPath\(\$0\)\s*\}/g)) {
          collect(
            lookup(mapped[1]!) ?? [{ kind: "unresolved", text: mapped[1]! }],
            base.value,
            settingsLine,
          );
        }
      }
    }
  }
  return { refs, skips };
};
