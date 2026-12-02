// @eslint/js 없이 필요한 규칙만 직접 고른다(devDependencies를 지시서의 네 개로 유지).
const base = {
  "no-undef": "error", "no-redeclare": "error", "no-dupe-keys": "error", "no-dupe-args": "error", "no-unreachable": "error",
  "no-const-assign": "error", "no-func-assign": "error", "no-self-assign": "error", "no-unsafe-negation": "error",
  "use-isnan": "error", "valid-typeof": "error", "no-cond-assign": "error", "no-fallthrough": "error", "no-sparse-arrays": "error",
  "no-dupe-else-if": "error", "no-duplicate-case": "error", "no-empty-pattern": "error", "no-ex-assign": "error",
  "no-global-assign": "error", "no-inner-declarations": "error", "no-irregular-whitespace": "error",
  "no-unsafe-finally": "error", "no-eval": "error", "no-implied-eval": "error", "no-new-func": "error", "no-script-url": "error",
  "no-throw-literal": "error", "no-extend-native": "error", "no-useless-escape": "warn", "getter-return": "error", "constructor-super": "error",
};

const browser = Object.fromEntries(
  ["window", "document", "localStorage", "location", "history", "navigator", "confirm", "alert", "console", "setTimeout",
   "clearTimeout", "TextDecoder", "TextEncoder", "FileReader", "File", "Blob", "Option", "HTMLElement", "globalThis",
   "EarthmatchCore", "requestAnimationFrame", "performance", "module", "CSS"].map((n) => [n, "readonly"]),
);
const node = Object.fromEntries(
  ["process", "console", "Buffer", "URL", "setTimeout", "clearTimeout", "globalThis", "TextDecoder", "TextEncoder",
   "performance", "module", "require", "document", "window", "localStorage", "location", "Storage", "File", "DataTransfer",
   "Event", "DOMException", "Element", "Document", "DocumentFragment", "getComputedStyle", "Math", "EarthmatchCore", "history"].map((n) => [n, "readonly"]),
);

export default [
  { ignores: ["node_modules/", "test-results/", "playwright-report/"] },
  {
    files: ["soil-prescription/site/*.js"],
    languageOptions: { sourceType: "script", ecmaVersion: 2024, globals: browser },
    rules: {
      ...base,
      "no-unused-vars": ["warn", { args: "none" }],
      // 구형 브라우저(Safari 15 미만 등)에 없는 API는 쓰지 않는다.
      "no-restricted-properties": ["error", { object: "Object", property: "hasOwn", message: "Object.hasOwn 대신 Object.prototype.hasOwnProperty.call" }],
      "no-restricted-globals": ["error", { name: "structuredClone", message: "구형 브라우저에 없습니다" }],
      "no-restricted-syntax": [
        "error",
        { selector: "CallExpression[callee.property.name='at']", message: "Array.prototype.at 대신 xs[xs.length - 1]" },
        { selector: "CallExpression[callee.property.name='replaceAll']", message: "replaceAll 대신 replace(/…/g, …)" },
        { selector: "CallExpression[callee.property.name='replaceChildren']", message: "replaceChildren 대신 innerHTML와 appendChild" },
        { selector: "Property[key.name='behavior'][value.value='instant']", message: "scrollTo behavior 'instant'는 구형 Safari에서 예외" },
        { selector: "Literal[regex.pattern=/\\(\\?<[=!]/]", message: "정규식 lookbehind 금지" },
      ],
    },
  },
  {
    files: ["tests/**/*.mjs", "*.mjs"],
    languageOptions: { sourceType: "module", ecmaVersion: 2024, globals: node },
    rules: { ...base, "no-unused-vars": ["warn", { args: "none" }], "no-empty": ["error", { allowEmptyCatch: true }] },
  },
];
