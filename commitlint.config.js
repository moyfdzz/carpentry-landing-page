export default {
  extends: ["@commitlint/config-conventional"],
  plugins: [
    {
      rules: {
        /**
         * @param {{ scope?: string | null }} parsed Parsed commit header.
         * @returns {[boolean, string]} Whether the scope is a ticket code, and the error message.
         */
        "scope-is-ticket": ({ scope }) => [
          /^CLB-\d+$/.test(scope ?? ""),
          "scope must be a ticket like CLB-12, e.g. feat(CLB-12): add services catalog",
        ],
      },
    },
  ],
  rules: {
    "scope-is-ticket": [2, "always"],
    "header-max-length": [2, "always", 100],
    // The ticket code is upper case, so the default scope-case rule would reject it.
    "scope-case": [0],
  },
};
