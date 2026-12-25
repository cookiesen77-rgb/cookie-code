// 原生源码 / 清单的轻量文本工具：去注释、跳字符串、按语句读表达式。

export const lineAt = (text: string, offset: number) => {
  let line = 1;
  for (let index = 0; index < offset && index < text.length; index++) {
    if (text.charCodeAt(index) === 10) line++;
  }
  return line;
};

// 把注释和字符串字面量替换成等长空白（保留换行），之后的正则和括号匹配不会被它们干扰。
// `keepStrings` 为真时只去注释（Swift / CMake 需要字符串内容）。
export const blankComments = (
  text: string,
  syntax: { readonly line: string; readonly block: boolean; readonly nestedBlock: boolean },
  keepStrings: boolean,
) => {
  const out = text.split("");
  const blank = (from: number, to: number) => {
    for (let index = from; index < to; index++) if (out[index] !== "\n") out[index] = " ";
  };
  let index = 0;
  while (index < text.length) {
    const char = text[index]!;
    if (text.startsWith(syntax.line, index)) {
      const end = text.indexOf("\n", index);
      const stop = end === -1 ? text.length : end;
      blank(index, stop);
      index = stop;
      continue;
    }
    if (syntax.block && text.startsWith("/*", index)) {
      let depth = 0;
      let cursor = index;
      while (cursor < text.length) {
        if (text.startsWith("/*", cursor)) {
          depth = syntax.nestedBlock ? depth + 1 : 1;
          cursor += 2;
        } else if (text.startsWith("*/", cursor)) {
          depth--;
          cursor += 2;
          if (depth === 0) break;
        } else cursor++;
      }
      blank(index, cursor);
      index = cursor;
      continue;
    }
    if (char === '"' || char === "'") {
      const triple = char === '"' && text.startsWith('"""', index);
      const quote = triple ? '"""' : char;
      let cursor = index + quote.length;
      while (cursor < text.length && !text.startsWith(quote, cursor)) {
        cursor += text[cursor] === "\\" && !triple ? 2 : 1;
      }
      cursor = Math.min(text.length, cursor + quote.length);
      if (!keepStrings) blank(index + 1, cursor - 1);
      index = cursor;
      continue;
    }
    index++;
  }
  return out.join("");
};

export const C_LIKE = { line: "//", block: true, nestedBlock: false } as const;
export const KOTLIN = { line: "//", block: true, nestedBlock: true } as const;
export const RUBY = { line: "#", block: false, nestedBlock: false } as const;

export const skipString = (text: string, index: number) => {
  const quote = text.startsWith('"""', index) ? '"""' : text[index]!;
  let cursor = index + quote.length;
  while (cursor < text.length && !text.startsWith(quote, cursor)) {
    cursor += text[cursor] === "\\" && quote.length === 1 ? 2 : 1;
  }
  return Math.min(text.length, cursor + quote.length);
};

// 从 start 读一个表达式到语句结尾：括号外遇到换行且 continuesLine 判定不续行时结束。
export const endOfExpression = (
  text: string,
  start: number,
  continuesLine: (before: string, after: string) => boolean,
) => {
  let depth = 0;
  let index = start;
  while (index < text.length) {
    const char = text[index]!;
    if (char === '"' || char === "'") {
      index = skipString(text, index);
      continue;
    }
    if ("([{".includes(char)) depth++;
    else if (")]}".includes(char)) {
      if (depth === 0) return index;
      depth--;
    } else if (char === "\n" && depth === 0) {
      const before = text.slice(start, index).trimEnd().at(-1) ?? "";
      const after = text.slice(index).trimStart()[0] ?? "";
      if (before !== "" && !continuesLine(before, after)) return index;
    }
    index++;
  }
  return index;
};
