import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/context/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  safelist: [
    'bg-green-500', 'bg-green-600',
    'bg-red-500',   'bg-red-600',
    'bg-sky-500',   'bg-sky-600',
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};
export default config;
