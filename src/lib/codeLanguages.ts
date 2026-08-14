import React from 'react';

/**
 * Normalizes language identifier and provides human-readable label
 */
export interface LanguageMeta {
  id: string;
  label: string;
}

const LANGUAGE_MAP: Record<string, LanguageMeta> = {
  // Shell / Bash
  bash: { id: 'bash', label: 'BASH' },
  sh: { id: 'bash', label: 'BASH' },
  shell: { id: 'bash', label: 'SHELL' },
  zsh: { id: 'bash', label: 'ZSH' },

  // Python
  python: { id: 'python', label: 'PYTHON' },
  py: { id: 'python', label: 'PYTHON' },

  // JavaScript / TypeScript / Web
  javascript: { id: 'javascript', label: 'JAVASCRIPT' },
  js: { id: 'javascript', label: 'JAVASCRIPT' },
  jsx: { id: 'javascript', label: 'JSX' },
  typescript: { id: 'typescript', label: 'TYPESCRIPT' },
  ts: { id: 'typescript', label: 'TYPESCRIPT' },
  tsx: { id: 'typescript', label: 'TSX' },
  json: { id: 'json', label: 'JSON' },
  jsonc: { id: 'json', label: 'JSON' },
  yaml: { id: 'yaml', label: 'YAML' },
  yml: { id: 'yaml', label: 'YAML' },
  html: { id: 'xml', label: 'HTML' },
  htm: { id: 'xml', label: 'HTML' },
  xml: { id: 'xml', label: 'XML' },
  svg: { id: 'xml', label: 'SVG' },
  css: { id: 'css', label: 'CSS' },
  scss: { id: 'scss', label: 'SCSS' },
  sass: { id: 'scss', label: 'SASS' },
  less: { id: 'less', label: 'LESS' },

  // DevOps & Data
  dockerfile: { id: 'dockerfile', label: 'DOCKERFILE' },
  docker: { id: 'dockerfile', label: 'DOCKERFILE' },
  sql: { id: 'sql', label: 'SQL' },
  pgsql: { id: 'sql', label: 'POSTGRESQL' },
  mysql: { id: 'sql', label: 'MYSQL' },
  markdown: { id: 'markdown', label: 'MARKDOWN' },
  md: { id: 'markdown', label: 'MARKDOWN' },
  graphql: { id: 'graphql', label: 'GRAPHQL' },
  gql: { id: 'graphql', label: 'GRAPHQL' },
  diff: { id: 'diff', label: 'DIFF' },
  makefile: { id: 'makefile', label: 'MAKEFILE' },
  make: { id: 'makefile', label: 'MAKEFILE' },
  ini: { id: 'ini', label: 'INI' },
  toml: { id: 'ini', label: 'TOML' },

  // Systems & Other Languages
  rust: { id: 'rust', label: 'RUST' },
  rs: { id: 'rust', label: 'RUST' },
  go: { id: 'go', label: 'GO' },
  golang: { id: 'go', label: 'GO' },
  c: { id: 'c', label: 'C' },
  cpp: { id: 'cpp', label: 'C++' },
  'c++': { id: 'cpp', label: 'C++' },
  cc: { id: 'cpp', label: 'C++' },
  csharp: { id: 'csharp', label: 'C#' },
  cs: { id: 'csharp', label: 'C#' },
  'c#': { id: 'csharp', label: 'C#' },
  java: { id: 'java', label: 'JAVA' },
  kotlin: { id: 'kotlin', label: 'KOTLIN' },
  kt: { id: 'kotlin', label: 'KOTLIN' },
  swift: { id: 'swift', label: 'SWIFT' },
  php: { id: 'php', label: 'PHP' },
  ruby: { id: 'ruby', label: 'RUBY' },
  rb: { id: 'ruby', label: 'RUBY' },
  r: { id: 'r', label: 'R' },
  lua: { id: 'lua', label: 'LUA' },
  plaintext: { id: 'plaintext', label: 'TEXT' },
  text: { id: 'plaintext', label: 'TEXT' },
  txt: { id: 'plaintext', label: 'TEXT' },
};

/**
 * Normalizes a raw language identifier from fenced markdown (e.g., 'py' -> { id: 'python', label: 'PYTHON' })
 */
export function normalizeLanguage(rawLang?: string): LanguageMeta {
  if (!rawLang) {
    return { id: 'plaintext', label: 'CODE' };
  }
  const clean = rawLang.toLowerCase().trim();
  if (LANGUAGE_MAP[clean]) {
    return LANGUAGE_MAP[clean];
  }
  // For any unsupported or custom language, preserve its clean label in uppercase
  return {
    id: clean,
    label: clean.toUpperCase(),
  };
}

/**
 * Extracts language identifier from element className (e.g., 'hljs language-python' or 'lang-bash')
 */
export function getLanguageFromClassName(className?: string): LanguageMeta {
  if (!className) {
    return { id: 'plaintext', label: 'CODE' };
  }
  const match = /(?:language|lang)-([\w#+-]+)/i.exec(className);
  if (match && match[1]) {
    return normalizeLanguage(match[1]);
  }
  return { id: 'plaintext', label: 'CODE' };
}

/**
 * Recursively extracts plain raw text from React element trees.
 * This guarantees clipboard copy gets the exact source text with all whitespace,
 * newlines, and symbols intact, never capturing DOM spans, tokens, or '[object Object]'.
 */
export function extractTextFromReactNode(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') {
    return '';
  }
  if (typeof node === 'string') {
    return node;
  }
  if (typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractTextFromReactNode).join('');
  }
  if (React.isValidElement(node)) {
    const props = node.props as { children?: React.ReactNode };
    if (props && props.children !== undefined) {
      return extractTextFromReactNode(props.children);
    }
  }
  return '';
}
