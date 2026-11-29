import globals from "globals";
import js from "@eslint/js";

export default [
  { ignores: ["dist", "test-results", "playwright-report"] },
  {
    languageOptions: {
      globals: globals.browser
    }
  },
  {
    // Tests and configs run in Node; e2e callbacks passed to page.evaluate run in the browser.
    files: ["*.js", "*.mjs", "tests/**", "e2e/**"],
    languageOptions: {
      globals: { ...globals.node, ...globals.browser }
    }
  },
  js.configs.recommended,
  {
    rules: {
      "indent": ["warn", 2, { "SwitchCase": 1 }],
      "linebreak-style": ["warn", "unix"],
      "quotes": ["warn", "double"],
      "semi": ["warn", "always"],
      "max-len": ["warn", { "code": 120 }],
      "no-console": ["warn", { allow: ["warn", "error"] }],
      "keyword-spacing": ["warn", { "before": true, "after": true }],
    }
  }
];
