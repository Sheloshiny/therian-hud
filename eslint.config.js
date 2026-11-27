/* eslint-disable @typescript-eslint/no-explicit-any */
export default {
  ignores: ["dist", "node_modules"],
  plugins: [
    {
      files: ["**/*.{js,mjs,cjs,ts,jsx,tsx}"],
      plugins: {
        react: (await import("eslint-plugin-react")).default,
        "react-hooks": (await import("eslint-plugin-react-hooks")).default,
        "react-refresh": (await import("eslint-plugin-react-refresh")).default,
      },
      languageOptions: {
        ecmaVersion: 2022,
        globals: { ...(await import("globals")).browser },
        parserOptions: { ecmaVersion: "latest", sourceType: "module" },
      },
    },
  ],
}
