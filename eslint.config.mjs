import nextConfig from "eslint-config-next";

const config = [...nextConfig];
config.push({
  rules: {
    "react-hooks/set-state-in-effect": "off",
    "react/no-unescaped-entities": "off",
    "@next/next/no-img-element": "off",
  },
});

export default config;
