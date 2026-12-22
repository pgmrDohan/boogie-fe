import globals from "globals";
import pluginJs from "@eslint/js";
import tseslint from "typescript-eslint";
import pluginReactConfig from "eslint-plugin-react/configs/recommended.js";
import {createRequire} from "node:module";

// eslint-plugin-react's "detect" calls an API ESLint 10 removed, so read the
// installed React version directly.
const {version: reactVersion} = createRequire(import.meta.url)(
  "react/package.json",
);

export default [
  {ignores: ["**/dist/**", "**/.yarn/**", ".pnp**", "**/.react-router/**"]},
  {
    languageOptions: {globals: globals.browser},
    settings: {react: {version: reactVersion}},
  },
  pluginJs.configs.recommended,
  ...tseslint.configs.recommended,
  pluginReactConfig,
  {rules: {"react/react-in-jsx-scope": "off"}},
];
