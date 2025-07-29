import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        "orange-primary": "#FF8C00",
        "blue-dark": "#00204A",
        white: "#FFFFFF",
        "gray-light": "#F3F4F6",
        "gray-dark": "#374151",
      },
    },
  },
  plugins: [],
};
export default config;
