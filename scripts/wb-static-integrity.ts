#!/usr/bin/env node
// fork: rebrand —— 改名后的只读完整性门禁：git 跟踪的软链、原生构建清单（CMake / podspec / Package.swift）
// 引用的路径、Kotlin `external fun` 与 JNI 导出符号。这三类断裂 JS 侧的类型检查和测试都看不到，
// JNI 不一致要到运行时才 UnsatisfiedLinkError。无法静态判定的引用计入「跳过」分类汇总，不算通过。

import * as NodeRuntime from "@effect/platform-node/NodeRuntime";
import * as NodeServices from "@effect/platform-node/NodeServices";
import * as Console from "effect/Console";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import * as Command from "effect/cli/Command";
import * as Flag from "effect/cli/Flag";
import * as ChildProcess from "effect/process/ChildProcess";
import * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";

import {
  checkJniConsistency,
  type KotlinExternal,
  parseJniExports,
  parseKotlinExternals,
} from "./lib/wb-integrity/jni.ts";
import {
  type CMakeLibrary,
  checkLoadLibraryConsistency,
  type KotlinLoadLibrary,
  parseKotlinLoadLibrary,
} from "./lib/wb-integrity/load-library.ts";
import {
  type Problem,
  type Skip,
  SKIP_REASON_LABELS,
  type SkipReason,
} from "./lib/wb-integrity/model.ts";
import {
  CMAKE_PATH_COMMANDS,
  expandCMake,
  looksLikeCMakePath,
  parseCMakeCommands,
  parsePodspecPatterns,
  parseSwiftPackage,
  splitGlob,
} from "./lib/wb-integrity/native-manifests.ts";

// 原生清单与 Kotlin / JNI 只在这两棵树里；软链检查覆盖整个仓库。
const NATIVE_ROOTS = ["apps/mobile-nitro", "apps/mobile/modules"] as const;

export class StaticIntegrityGitError extends Schema.TaggedError<StaticIntegrityGitError>()(
  "StaticIntegrityGitError",
  { args: Schema.String, detail: Schema.String },
) {
  override get message(): string {
    return `git ${this.args} failed: ${this.detail}`;
  }
}

export class StaticIntegrityReadError extends Schema.TaggedError<StaticIntegrityReadError>()(
  "StaticIntegrityReadError",
  { path: Schema.String, cause: Schema.Defect() },
) {
  override get message(): string {
    return `Failed to read ${this.path}.`;
  }
}

export class StaticIntegrityViolationError extends Schema.TaggedError<StaticIntegrityViolationError>()(
  "StaticIntegrityViolationError",
  { problemCount: Schema.Int },
) {
  override get message(): string {
    return `${this.problemCount} static integrity problem(s) found.`;
  }
}

const runGit = Effect.fn("wbStaticIntegrity.git")(function* (
  root: string,
  args: ReadonlyArray<string>,
  acceptedExitCodes: ReadonlyArray<number> = [0],
) {
  const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
  const label = args.length > 4 ? `${args.slice(0, 4).join(" ")} …` : args.join(" ");
  const [stdout, stderr, exitCode] = yield* Effect.scoped(
    Effect.gen(function* () {
      const handle = yield* spawner.spawn(
        ChildProcess.make("git", ["-c", "core.quotePath=false", ...args], { cwd: root }),
      );
      return yield* Effect.all(
        [
          Stream.mkString(Stream.decodeText(handle.stdout)),
          Stream.mkString(Stream.decodeText(handle.stderr)),
          handle.exitCode,
        ],
        { concurrency: "unbounded" },
      );
    }),
  ).pipe(
    Effect.mapError((cause) => new StaticIntegrityGitError({ args: label, detail: String(cause) })),
  );
  if (!acceptedExitCodes.includes(Number(exitCode))) {
    return yield* new StaticIntegrityGitError({
      args: label,
      detail: `exit ${exitCode}: ${stderr.trim()}`,
    });
  }
  return stdout;
});

const splitNul = (output: string) => output.split("\0").filter((entry) => entry.length > 0);

const pathExists = (target: string) =>
  Effect.service(FileSystem.FileSystem).pipe(
    Effect.flatMap((fs) => fs.exists(target)),
    Effect.mapError((cause) => new StaticIntegrityReadError({ path: target, cause })),
  );

const readText = (target: string) =>
  Effect.service(FileSystem.FileSystem).pipe(
    Effect.flatMap((fs) => fs.readFileString(target)),
    Effect.mapError((cause) => new StaticIntegrityReadError({ path: target, cause })),
  );

export const scanSymlinks = Effect.fn("wbStaticIntegrity.scanSymlinks")(function* (root: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const links = splitNul(yield* runGit(root, ["ls-files", "--stage", "-z"]))
    .filter((entry) => entry.startsWith("120000 "))
    .map((entry) => entry.slice(entry.indexOf("\t") + 1));
  const problems: Array<Problem> = [];
  const skips: Array<Skip> = [];
  for (const link of links) {
    const absolute = path.join(root, link);
    const target = yield* fs.readLink(absolute).pipe(Effect.orElseSucceed(() => undefined));
    if (target === undefined) {
      skips.push({ reason: "symlink-not-checked-out", location: link, detail: "" });
      continue;
    }
    const resolved = path.resolve(path.dirname(absolute), target);
    if (path.isAbsolute(target) || path.relative(root, resolved).startsWith("..")) {
      problems.push({
        kind: "symlink-escapes-repo",
        location: link,
        detail: `-> ${target}（其他机器上不存在）`,
      });
    } else if (!(yield* pathExists(resolved))) {
      problems.push({ kind: "symlink-dangling", location: link, detail: `-> ${target}` });
    }
  }
  return { count: links.length, problems, skips };
});

interface ManifestRef {
  readonly location: string;
  readonly raw: string;
  // 绝对路径；glob 不为空时它是 glob 的根目录。
  readonly target: string;
  readonly glob: string | undefined;
  // 缺失时按此原因跳过而不报问题。
  readonly missingReason?: SkipReason;
}

interface ManifestScan {
  readonly refs: Array<ManifestRef>;
  readonly skips: Array<Skip>;
  readonly libraries: Array<CMakeLibrary>;
}

// 按 ABI 分目录的预编译库（jniLibs/<abi>/x.so）：任一 ABI 存在即算引用有效。
const CMAKE_FRAGMENT_VARS: ReadonlyArray<readonly [string, string]> = [["ANDROID_ABI", "*"]];

interface CMakeContext {
  // 相对路径的基准；独立的 .cmake 片段（由外部构建 include）不知道它。
  readonly sourceDir: string | undefined;
  readonly vars: Map<string, string>;
  readonly visited: Set<string>;
}

const scanCMake = Effect.fn("wbStaticIntegrity.scanCMake")(function* (
  root: string,
  file: string,
  context: CMakeContext,
  out: ManifestScan,
): Effect.fn.Return<void, StaticIntegrityReadError, FileSystem.FileSystem | Path.Path> {
  const path = yield* Path.Path;
  context.visited.add(file);
  const text = yield* readText(file);
  const listDir = path.dirname(file);
  const generated = file.includes("/nitrogen/generated/");
  const outerListDir = context.vars.get("CMAKE_CURRENT_LIST_DIR");
  context.vars.set("CMAKE_CURRENT_LIST_DIR", listDir);
  for (const command of parseCMakeCommands(text)) {
    const location = `${path.relative(root, file)}:${command.line}`;
    if (command.name === "set" && command.args.length > 0) {
      const values = command.args.slice(1).map((argument) => argument.value);
      const stop = values.findIndex((value) => value === "CACHE" || value === "PARENT_SCOPE");
      const own = stop === -1 ? values : values.slice(0, stop);
      const expanded = own.length === 1 ? expandCMake(own[0]!, context.vars) : undefined;
      if (expanded === undefined) context.vars.delete(command.args[0]!.value);
      else context.vars.set(command.args[0]!.value, expanded);
      continue;
    }
    if (command.name === "add_library" && command.args.length > 0) {
      const target = command.args[0]!.value;
      const words = command.args.slice(1).map((argument) => argument.value);
      const kind = words.some((word) => word === "SHARED")
        ? "shared"
        : words.some((word) => word === "MODULE")
          ? "module"
          : "other";
      const imported = words.includes("IMPORTED");
      out.libraries.push({
        target,
        kind,
        imported,
        importedLocation: undefined,
        location,
      });
    }
    if (command.name === "set_target_properties") {
      const targets = new Set<string>();
      let index = 0;
      while (index < command.args.length) {
        const word = command.args[index]!.value;
        if (["PROPERTIES", "IMPORTED_LOCATION"].includes(word)) break;
        targets.add(word);
        index++;
      }
      const propertyStart = command.args.findIndex((argument) => argument.value === "PROPERTIES");
      index = (propertyStart === -1 ? index : propertyStart) + 1;
      while (index + 1 < command.args.length) {
        const property = command.args[index]!.value;
        const value = command.args[index + 1]!.value;
        if (property === "IMPORTED_LOCATION") {
          const expanded = expandCMake(value, context.vars);
          for (const library of out.libraries) {
            if (targets.has(library.target)) {
              library.importedLocation = expanded ?? library.importedLocation;
            }
          }
        }
        index += 2;
      }
    }
    if (!CMAKE_PATH_COMMANDS.has(command.name)) continue;
    for (const argument of command.args) {
      if (!looksLikeCMakePath(argument.value)) continue;
      const expanded = expandCMake(argument.value, context.vars);
      if (expanded === undefined || (!path.isAbsolute(expanded) && !context.sourceDir)) {
        out.skips.push({ reason: "unresolved-expression", location, detail: argument.value });
        continue;
      }
      const target = path.resolve(context.sourceDir ?? listDir, expanded);
      const { prefix, glob } = splitGlob(target);
      out.refs.push({
        location,
        raw: argument.value,
        target: prefix,
        glob,
        ...(generated && command.name.endsWith("include_directories")
          ? { missingReason: "nitrogen-template-include" as const }
          : {}),
      });
      if (
        command.name === "include" &&
        target.endsWith(".cmake") &&
        !context.visited.has(target) &&
        (yield* pathExists(target))
      ) {
        yield* scanCMake(root, target, context, out);
      }
    }
  }
  if (outerListDir === undefined) context.vars.delete("CMAKE_CURRENT_LIST_DIR");
  else context.vars.set("CMAKE_CURRENT_LIST_DIR", outerListDir);
});

const scanPodspec = Effect.fn("wbStaticIntegrity.scanPodspec")(function* (
  root: string,
  file: string,
  out: ManifestScan,
) {
  const path = yield* Path.Path;
  const relative = path.relative(root, file);
  const { patterns, unresolved } = parsePodspecPatterns(yield* readText(file));
  for (const { pattern, line } of unresolved) {
    out.skips.push({
      reason: "unresolved-expression",
      location: `${relative}:${line}`,
      detail: pattern,
    });
  }
  for (const { pattern, line } of patterns) {
    const { prefix, glob } = splitGlob(pattern);
    out.refs.push({
      location: `${relative}:${line}`,
      raw: pattern,
      target: path.resolve(path.dirname(file), prefix),
      glob,
    });
  }
});

const scanSwiftPackage = Effect.fn("wbStaticIntegrity.scanSwiftPackage")(function* (
  root: string,
  file: string,
  out: ManifestScan,
) {
  const path = yield* Path.Path;
  const relative = path.relative(root, file);
  const { refs, skips } = parseSwiftPackage(yield* readText(file));
  for (const skip of skips) {
    out.skips.push({
      reason: skip.reason,
      location: `${relative}:${skip.line}`,
      detail: skip.detail,
    });
  }
  for (const ref of refs) {
    out.refs.push({
      location: `${relative}:${ref.line}`,
      raw: ref.raw,
      target: path.resolve(path.dirname(file), ref.relativePath),
      glob: undefined,
    });
  }
});

// 缺失路径若落在 gitignore 的目录（生成物、下载的 vendor），说明要先跑生成步骤，不算改名问题。
// 软链目录下的路径 git check-ignore 会拒绝，所以先把最深的已存在祖先解析成真实路径。
const canonicalize = Effect.fn("wbStaticIntegrity.canonicalize")(function* (target: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  let existing = target;
  const missing: Array<string> = [];
  while (!(yield* pathExists(existing))) {
    missing.unshift(path.basename(existing));
    existing = path.dirname(existing);
  }
  const real = yield* fs
    .realPath(existing)
    .pipe(Effect.mapError((cause) => new StaticIntegrityReadError({ path: existing, cause })));
  return path.join(real, ...missing);
});

const resolveManifestRefs = Effect.fn("wbStaticIntegrity.resolveManifestRefs")(function* (
  root: string,
  refs: ReadonlyArray<ManifestRef>,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const missing: Array<{ readonly ref: ManifestRef; readonly relative: string }> = [];
  for (const ref of refs) {
    const found =
      ref.glob === undefined
        ? yield* pathExists(ref.target)
        : (yield* fs
            .glob(ref.glob, { root: ref.target })
            .pipe(
              Effect.mapError((cause) => new StaticIntegrityReadError({ path: ref.target, cause })),
            )).length > 0;
    if (!found) {
      missing.push({ ref, relative: path.relative(root, yield* canonicalize(ref.target)) });
    }
  }
  const candidates = [...new Set(missing.map((entry) => entry.relative))].filter(
    (relative) => !relative.startsWith(".."),
  );
  const ignored = new Set(
    candidates.length === 0
      ? []
      : (yield* runGit(root, ["check-ignore", "--", ...candidates], [0, 1]))
          .split("\n")
          .filter((line) => line.length > 0),
  );
  const problems: Array<Problem> = [];
  const skips: Array<Skip> = [];
  for (const { ref, relative } of missing) {
    const shown = ref.glob === undefined ? relative : `${relative}/${ref.glob}`;
    if (ref.missingReason !== undefined) {
      skips.push({ reason: ref.missingReason, location: ref.location, detail: shown });
    } else if (ignored.has(relative)) {
      skips.push({ reason: "generated-path", location: ref.location, detail: shown });
    } else {
      problems.push({
        kind: "manifest-path-missing",
        location: ref.location,
        detail: `${ref.raw} → ${shown}${ref.glob === undefined ? " 不存在" : " 没有匹配任何文件"}`,
      });
    }
  }
  return { problems, skips };
});

export interface StaticIntegrityReport {
  readonly problems: ReadonlyArray<Problem>;
  readonly skips: ReadonlyArray<Skip>;
  readonly stats: {
    readonly symlinks: number;
    readonly manifests: number;
    readonly manifestRefs: number;
    readonly kotlinExternals: number;
    readonly jniExports: number;
    readonly loadLibraries: number;
    readonly loadCalls: number;
  };
}

export const runStaticIntegrity = Effect.fn("wbStaticIntegrity.run")(function* (root: string) {
  const path = yield* Path.Path;
  const symlinks = yield* scanSymlinks(root);
  const files = splitNul(
    yield* runGit(root, [
      "ls-files",
      "-z",
      "--cached",
      "--others",
      "--exclude-standard",
      "--",
      ...NATIVE_ROOTS,
    ]),
  );
  const present: Array<string> = [];
  for (const file of new Set(files)) {
    if (yield* pathExists(path.join(root, file))) present.push(file);
  }
  const byName = (predicate: (file: string) => boolean) =>
    present.filter(predicate).map((file) => path.join(root, file));

  const manifests: ManifestScan = { refs: [], skips: [], libraries: [] };
  const cmakeLists = byName((file) => path.basename(file) === "CMakeLists.txt");
  const cmakeFragments = byName((file) => file.endsWith(".cmake"));
  const visited = new Set<string>();
  for (const file of cmakeLists) {
    const directory = path.dirname(file);
    const vars = new Map([
      ...CMAKE_FRAGMENT_VARS,
      ...["CMAKE_SOURCE_DIR", "PROJECT_SOURCE_DIR", "CMAKE_CURRENT_SOURCE_DIR"].map(
        (name) => [name, directory] as const,
      ),
    ]);
    yield* scanCMake(root, file, { sourceDir: directory, vars, visited }, manifests);
  }
  for (const file of cmakeFragments.filter((fragment) => !visited.has(fragment))) {
    const vars = new Map(CMAKE_FRAGMENT_VARS);
    yield* scanCMake(root, file, { sourceDir: undefined, vars, visited }, manifests);
  }
  const podspecs = byName((file) => file.endsWith(".podspec"));
  for (const file of podspecs) yield* scanPodspec(root, file, manifests);
  const swiftPackages = byName((file) => path.basename(file) === "Package.swift");
  for (const file of swiftPackages) yield* scanSwiftPackage(root, file, manifests);
  const manifestResult = yield* resolveManifestRefs(root, manifests.refs);

  const externals: Array<KotlinExternal & { readonly file: string }> = [];
  for (const file of present.filter((candidate) => candidate.endsWith(".kt"))) {
    const text = yield* readText(path.join(root, file));
    if (!text.includes("external")) continue;
    for (const external of parseKotlinExternals(text, path.basename(file))) {
      externals.push({ ...external, file });
    }
  }
  const exports: Array<{ readonly symbol: string; readonly file: string; readonly line: number }> =
    [];
  for (const file of present.filter((candidate) =>
    /\.(c|cc|cpp|cxx|h|hh|hpp|m|mm)$/.test(candidate),
  )) {
    const text = yield* readText(path.join(root, file));
    if (!text.includes("Java_")) continue;
    for (const entry of parseJniExports(text)) exports.push({ ...entry, file });
  }
  // 头文件声明和 .cpp 定义会重复出现同一符号，按符号去重。
  const uniqueExports = [...new Map(exports.map((entry) => [entry.symbol, entry])).values()];
  const jni = checkJniConsistency(externals, uniqueExports);

  const loadCalls: Array<KotlinLoadLibrary & { readonly file: string }> = [];
  for (const file of present.filter((candidate) => candidate.endsWith(".kt"))) {
    const text = yield* readText(path.join(root, file));
    if (!text.includes("loadLibrary")) continue;
    for (const call of parseKotlinLoadLibrary(text)) loadCalls.push({ ...call, file });
  }
  const loadLibrary = checkLoadLibraryConsistency(manifests.libraries, loadCalls);

  return {
    problems: [
      ...symlinks.problems,
      ...manifestResult.problems,
      ...jni.problems,
      ...loadLibrary.problems,
    ],
    skips: [
      ...symlinks.skips,
      ...manifests.skips,
      ...manifestResult.skips,
      ...jni.skips,
      ...loadLibrary.skips,
    ],
    stats: {
      symlinks: symlinks.count,
      manifests: cmakeLists.length + cmakeFragments.length + podspecs.length + swiftPackages.length,
      manifestRefs: manifests.refs.length,
      kotlinExternals: externals.length,
      jniExports: uniqueExports.length,
      loadLibraries: loadLibrary.loadable.length,
      loadCalls: loadCalls.length,
    },
  } satisfies StaticIntegrityReport;
});

const printReport = Effect.fn("wbStaticIntegrity.printReport")(function* (
  report: StaticIntegrityReport,
  verbose: boolean,
) {
  const { stats } = report;
  yield* Console.log(
    `软链 ${stats.symlinks} 个；原生清单 ${stats.manifests} 个（路径引用 ${stats.manifestRefs} 处）；` +
      `Kotlin external fun ${stats.kotlinExternals} 个；JNI 导出 ${stats.jniExports} 个；` +
      `可加载库 ${stats.loadLibraries} 个；loadLibrary 调用 ${stats.loadCalls} 个。`,
  );
  for (const problem of report.problems) {
    yield* Console.error(`✗ [${problem.kind}] ${problem.location}  ${problem.detail}`);
  }
  const counts = new Map<SkipReason, number>();
  for (const skip of report.skips) counts.set(skip.reason, (counts.get(skip.reason) ?? 0) + 1);
  if (counts.size > 0) {
    yield* Console.log("跳过（无法静态判定，不算通过）：");
    for (const [reason, count] of counts) {
      yield* Console.log(
        `  ${String(count).padStart(4)}  ${reason}：${SKIP_REASON_LABELS[reason]}`,
      );
      if (!verbose) continue;
      for (const skip of report.skips.filter((candidate) => candidate.reason === reason)) {
        yield* Console.log(`          ${skip.location}  ${skip.detail}`);
      }
    }
    if (!verbose) yield* Console.log("  （加 --verbose 列出每一处）");
  }
  yield* Console.log(`问题 ${report.problems.length} 个。`);
});

export const wbStaticIntegrityCommand = Command.make(
  "wb-static-integrity",
  {
    verbose: Flag.Boolean("verbose").pipe(
      Flag.withDescription("List every skipped reference."),
      Flag.withDefault(false),
    ),
  },
  Effect.fn("wbStaticIntegrity.command")(function* ({ verbose }) {
    const path = yield* Path.Path;
    const root = yield* path.fromFileUrl(new URL("..", import.meta.url));
    const report = yield* runStaticIntegrity(root);
    yield* printReport(report, verbose);
    if (report.problems.length > 0) {
      return yield* new StaticIntegrityViolationError({ problemCount: report.problems.length });
    }
  }),
).pipe(
  Command.withDescription(
    "Read-only rename integrity gate: tracked symlinks, native manifest paths, Kotlin external fun ↔ JNI exports.",
  ),
);

if (import.meta.main) {
  Command.run(wbStaticIntegrityCommand, { version: "0.0.0" }).pipe(
    Effect.provide(NodeServices.layer),
    NodeRuntime.runMain,
  );
}
