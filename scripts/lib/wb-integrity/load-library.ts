// Kotlin `System.loadLibrary("x")` 与 CMake 里声明的可加载库（SHARED / MODULE）名对照。
// 加载名与 target 名可以不同：IMPORTED 库按 IMPORTED_LOCATION 的文件名（libx.so → x）加载。

import type { Problem, Skip } from "./model.ts";
import { blankComments, KOTLIN, lineAt } from "./source-text.ts";

export interface KotlinLoadLibrary {
  readonly library: string;
  readonly line: number;
}

// 库名在字符串字面量里，这里必须保留字符串（只去注释）。
export const parseKotlinLoadLibrary = (text: string): Array<KotlinLoadLibrary> =>
  [...blankComments(text, KOTLIN, true).matchAll(/\bSystem\.loadLibrary\(\s*"([^"]+)"\s*\)/g)].map(
    (match) => ({ library: match[1]!, line: lineAt(text, match.index) }),
  );

export interface CMakeLibrary {
  readonly target: string;
  kind: "shared" | "module" | "other";
  readonly imported: boolean;
  importedLocation: string | undefined;
  readonly location: string;
}

const LIBRARY_NAME = /(?:^|\/)lib([^/]+?)(?:\.so(?:\.\d+)*)?$/;

export const checkLoadLibraryConsistency = (
  libraries: ReadonlyArray<CMakeLibrary>,
  calls: ReadonlyArray<KotlinLoadLibrary & { readonly file: string }>,
) => {
  const loadable = new Map<string, CMakeLibrary>();
  const skips: Array<Skip> = [];
  for (const library of libraries) {
    if (library.kind === "other") continue;
    if (!library.imported) {
      loadable.set(library.target, library);
      continue;
    }
    if (library.importedLocation === undefined) {
      skips.push({
        reason: "unresolved-expression",
        location: library.location,
        detail: `${library.target}（IMPORTED）的 IMPORTED_LOCATION 无法静态求值`,
      });
      continue;
    }
    const name = LIBRARY_NAME.exec(library.importedLocation)?.[1];
    if (name === undefined) {
      skips.push({
        reason: "unresolved-expression",
        location: library.location,
        detail: `${library.target} 的 IMPORTED_LOCATION 不是 lib*.so：${library.importedLocation}`,
      });
      continue;
    }
    loadable.set(name, library);
  }
  const problems: Array<Problem> = [];
  for (const call of calls) {
    if (loadable.has(call.library)) continue;
    problems.push({
      kind: "load-library-missing",
      location: `${call.file}:${call.line}`,
      detail: `System.loadLibrary("${call.library}") 在 CMake 清单里没有对应的 SHARED / MODULE 库`,
    });
  }
  return { problems, skips, loadable: [...loadable.keys()] };
};
