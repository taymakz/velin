import js from "@eslint/js"
import eslintConfigPrettier from "eslint-config-prettier"
// Importing `eslint-plugin-only-warn` has a side effect: it patches
// `Linter.prototype.verify` at import time and downgrades every error-severity
// message to a warning. The `plugins: { onlyWarn }` block below is decorative —
// deleting the block alone changes nothing, and `--print-config` cannot see the
// patch (it reports the configured severity, not the reported one). So the
// failure mode for `eslint` lives in `--max-warnings` (see the `lint` scripts in
// apps/admin/package.json and packages/ui/package.json): the totals there are
// frozen, so new findings fail the gate instead of growing silently.
import onlyWarn from "eslint-plugin-only-warn"
import reactDoctor from "eslint-plugin-react-doctor"
import turboPlugin from "eslint-plugin-turbo"
import tseslint from "typescript-eslint"
import { plugin as shadcn } from "@shadcn/lint"

/**
 * A shared ESLint configuration for the repository.
 *
 * @type {import("eslint").Linter.Config}
 * */
export const config = [
  js.configs.recommended,
  eslintConfigPrettier,
  ...tseslint.configs.recommended,
  // Framework-agnostic React Doctor rules. Both `next.js` (the app) and
  // `react-internal.js` (packages/ui) spread this config, so a rule enabled
  // here lands in both — see ./next.js for the Next-specific layer.
  reactDoctor.configs.recommended,
  {
    plugins: {
      onlyWarn,
    },
  },
  {
    plugins: {
      turbo: turboPlugin,
    },
    rules: {
      "turbo/no-undeclared-env-vars": "warn",
    },
  },
  {
    // @shadcn/lint is registered but no rules are enabled yet.
    // See https://github.com/shadcn-ui/lint#rules
    plugins: {
      shadcn,
    },
  },
  {
    ignores: ["dist/**", ".next/**", "**/.turbo/**", "**/coverage/**"],
  },
]
