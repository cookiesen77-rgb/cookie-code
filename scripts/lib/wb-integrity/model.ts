// wb-static-integrity 的报告模型：问题必须修，跳过项是无法静态判定的引用。

export type ProblemKind =
  | "symlink-dangling"
  | "symlink-escapes-repo"
  | "manifest-path-missing"
  | "jni-export-missing"
  | "jni-export-orphan"
  | "load-library-missing";

export type SkipReason =
  | "generated-path"
  | "nitrogen-template-include"
  | "unresolved-expression"
  | "optional-path"
  | "relocated-package"
  | "symlink-not-checked-out"
  | "no-jni-exports-in-module"
  | "anonymous-kotlin-class";

export const SKIP_REASON_LABELS: Record<SkipReason, string> = {
  "generated-path":
    "引用落在 gitignore 的生成 / 下载目录（nitrogen/generated、vendor 等），需先跑生成步骤",
  "nitrogen-template-include":
    "nitrogen 模板固定写入的 include 目录，模块没有平台专属 C++ 时本就为空（上游相同）",
  "unresolved-expression": "引用依赖运行时变量、函数调用或闭包，无法静态求值",
  "optional-path": "清单用 .filter(exists) 声明为可选",
  "relocated-package": "SwiftPM .package(path:) 由 nitro-ui 在暂存目录重定位",
  "symlink-not-checked-out": "软链未检出（稀疏检出）",
  "no-jni-exports-in-module": "模块内没有 Java_ 导出（可能走 RegisterNatives 或别处提供）",
  "anonymous-kotlin-class": "external fun 位于匿名对象内",
};

export interface Problem {
  readonly kind: ProblemKind;
  readonly location: string;
  readonly detail: string;
}

export interface Skip {
  readonly reason: SkipReason;
  readonly location: string;
  readonly detail: string;
}
