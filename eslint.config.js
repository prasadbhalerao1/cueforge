/**
 * @file Repository-wide ESLint flat config.
 * Owns: type-checked TypeScript rules, size/complexity limits, JSDoc, accessibility and layer-boundary rules.
 * Does not: format code (Prettier does) or find unused exports (knip does).
 * Why: the rules in CLAUDE.md are only real if a machine enforces them on every commit.
 */
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import jsxA11y from "eslint-plugin-jsx-a11y";
import jsdoc from "eslint-plugin-jsdoc";
import globals from "globals";

/** Imports that would break the one-way dependency direction (CLAUDE.md §4). */
const domainBoundary = {
  patterns: [
    {
      group: ["**/features/**", "**/components/**", "**/server/**", "**/lib/**", "**/store/**"],
      message: "src/domain is pure: no UI, server or I/O imports.",
    },
    {
      group: ["react", "react-dom", "hono", "hono/*", "node:*"],
      message: "src/domain is pure and isomorphic.",
    },
  ],
};

export default tseslint.config(
  {
    ignores: ["**/node_modules/**", "dist/**", "coverage/**", ".vercel/**", ".kit/**", "**/*.d.ts"],
  },
  js.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      jsdoc.configs["flat/recommended-typescript-error"],
    ],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      "max-lines": ["error", { max: 150, skipBlankLines: true, skipComments: true }],
      "max-lines-per-function": ["error", { max: 40, skipBlankLines: true, skipComments: true }],
      complexity: ["error", 10],
      "max-params": ["error", 3],
      "max-depth": ["error", 3],
      "no-console": "error",
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/consistent-type-assertions": ["error", { assertionStyle: "never" }],
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: "Render external text as text nodes.",
        },
      ],
      "jsdoc/require-jsdoc": [
        "error",
        {
          publicOnly: true,
          require: { FunctionDeclaration: true, ArrowFunctionExpression: false },
        },
      ],
      "jsdoc/require-param": "error",
      "jsdoc/require-returns": "error",
      "jsdoc/tag-lines": "off",
    },
  },
  {
    // A component's JSX is markup, not logic; it gets more lines, plain .ts keeps 40. Props are documented on their type.
    files: ["src/**/*.tsx"],
    extends: [reactHooks.configs.flat["recommended-latest"], jsxA11y.flatConfigs.strict],
    languageOptions: { globals: globals.browser },
    rules: {
      "max-lines-per-function": ["error", { max: 80, skipBlankLines: true, skipComments: true }],
      complexity: ["error", 12],
      "jsdoc/require-param": ["error", { checkDestructured: false }],
      "jsdoc/check-param-names": ["error", { checkDestructured: false }],
      "jsdoc/require-returns": "off",
    },
  },
  { files: ["src/domain/**/*.ts"], rules: { "no-restricted-imports": ["error", domainBoundary] } },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/schemas/**", "src/domain/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/server/**"],
              message: "The UI talks to the API only over HTTP (src/lib/api-client.ts).",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["server/**/*.ts", "api/**/*.ts", "scripts/**/*.mjs", "*.{js,ts}"],
    languageOptions: { globals: globals.node },
  },
  {
    files: ["**/*.test.{ts,tsx}"],
    rules: {
      "max-lines-per-function": "off",
      "max-lines": "off",
      "max-params": "off",
      "jsdoc/require-jsdoc": "off",
      "@typescript-eslint/no-non-null-assertion": "off",
    },
  },
  { files: ["**/*.{js,mjs}"], rules: { "no-console": "off" } },
);
