// Static analysis with types. The limits of size and complexity are part of the quality model (maintainability).
import hooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["node_modules/**", "dist/**", "reports/**", "public/**", "quality/**", "demo/**", "data/raw/**", "research/cache/**", "scripts/**", "entregables/**", "**/*.mjs", "src/platform/pillPhoto.ts"] },
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    linterOptions: { reportUnusedDisableDirectives: "error" },
    rules: {
      eqeqeq: "error",
      "no-console": "error",
      // A switch with `default` says on purpose what happens with the rest.
      "@typescript-eslint/switch-exhaustiveness-check": ["error", { considerDefaultExhaustiveForUnions: true }],
      // Numbers are safe inside a template; everything else must be a text.
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
      // `!` is used where a previous line guarantees the value. The compiler has noUncheckedIndexedAccess off.
      "@typescript-eslint/no-non-null-assertion": "off",
      "@typescript-eslint/no-confusing-void-expression": ["error", { ignoreArrowShorthand: true }],
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^(_|React$)" }],
      // No object of the app uses `this`, and the ports ask for a promise even where the adapter answers at once.
      "@typescript-eslint/unbound-method": "off",
      "@typescript-eslint/require-await": "off",
      // The numbers of expo-notifications are copied, because importing that module needs a phone.
      "@typescript-eslint/no-unsafe-enum-assignment": "off",
      // Metro turns require of an image, font or sound into its address.
      "@typescript-eslint/no-require-imports": "off",
    },
  },
  {
    files: ["src/**/*.ts", "src/**/*.tsx", "App.tsx"],
    plugins: { "react-hooks": hooks },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",
      complexity: ["error", 10],
      "max-depth": ["error", 3],
      "max-params": ["error", 7],
      "max-lines": ["error", 400],
    },
  },
  // Screens: each `?:` and `&&` of the JSX counts as a branch, so the limit is higher.
  { files: ["src/ui/**/*.tsx", "App.tsx"], rules: { complexity: ["error", 18] } },
  // Files with require, and browser features that old browsers do not have although their types say otherwise.
  { files: ["App.tsx", "src/platform/*"], rules: { "@typescript-eslint/no-unsafe-assignment": "off", "@typescript-eslint/no-unnecessary-condition": "off" } },
  // Tests build damaged data and fake devices on purpose, so the rules about unknown types do not apply to them.
  {
    files: ["test/**/*.ts", "research/**/*.ts", "e2e/**/*.ts", "playwright.config.ts"],
    rules: {
      "no-console": "off",
      "@typescript-eslint/no-unsafe-assignment": "off", "@typescript-eslint/no-unsafe-member-access": "off", "@typescript-eslint/no-unsafe-return": "off",
      "@typescript-eslint/no-unsafe-call": "off", "@typescript-eslint/no-explicit-any": "off", "@typescript-eslint/no-unnecessary-condition": "off",
      "@typescript-eslint/no-unnecessary-type-parameters": "off", "@typescript-eslint/no-unsafe-argument": "off", "@typescript-eslint/no-invalid-void-type": "off",
      "@typescript-eslint/no-floating-promises": ["error", { allowForKnownSafeCalls: [{ from: "package", package: "node:test", name: ["test", "describe", "it"] }] }],
    },
  },
);
