import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Paleta oficial Fergis Marrero:
        // Rojo cereza profundo #8F263D | Marrón #79543B | Verde oliva #77764B
        // Beige #E8D8C3 | Amarillo clarito #FFF5B8 | Rosa claro #F4D6DC
        primary: "#8F263D",
        "primary-container": "#A8344D",
        "on-primary": "#ffffff",
        "on-primary-container": "#F4D6DC",
        "primary-fixed": "#F4D6DC",
        "primary-fixed-dim": "#E8B8C2",
        "on-primary-fixed": "#3B0A16",
        "on-primary-fixed-variant": "#8F263D",

        secondary: "#79543B",
        "secondary-container": "#E8D8C3",
        "on-secondary": "#ffffff",
        "on-secondary-container": "#5C3E2A",
        "secondary-fixed": "#FFF5B8",
        "secondary-fixed-dim": "#EDE0A0",
        "on-secondary-fixed": "#3D2716",
        "on-secondary-fixed-variant": "#79543B",

        tertiary: "#77764B",
        "tertiary-container": "#8F8E5E",
        "on-tertiary": "#ffffff",
        "on-tertiary-container": "#FFF5B8",
        "tertiary-fixed": "#EAE9C8",
        "tertiary-fixed-dim": "#D3D2A5",
        "on-tertiary-fixed": "#262614",
        "on-tertiary-fixed-variant": "#595836",

        surface: "#FAF5EE",
        "surface-bright": "#FDFBF7",
        "surface-dim": "#E8D8C3",
        "surface-variant": "#EFE3D3",
        "surface-container-lowest": "#FFFDF9",
        "surface-container-low": "#F6EFE5",
        "surface-container": "#F0E5D7",
        "surface-container-high": "#E8D8C3",
        "surface-container-highest": "#DFCCB3",
        background: "#FAF5EE",

        "on-surface": "#2E1E14",
        "on-surface-variant": "#634836",
        "on-background": "#2E1E14",
        outline: "#8C7260",
        "outline-variant": "#D9C7B2",

        error: "#ba1a1a",
        "error-container": "#ffdad6",
        "on-error": "#ffffff",
        "on-error-container": "#93000a",
      },
      fontFamily: {
        serif: ["'Noto Serif'", "serif"],
        sans: ["'Plus Jakarta Sans'", "sans-serif"],
      },
      borderRadius: {
        DEFAULT: "0.25rem",
        lg: "0.5rem",
        xl: "0.75rem",
        "2xl": "1rem",
        "3xl": "1.5rem",
      },
      spacing: {
        gutter: "1.25rem",
        "gutter-mobile": "0.75rem",
        "space-xs": "0.25rem",
        "space-sm": "0.5rem",
        "space-md": "1rem",
        "space-lg": "1.5rem",
        "space-xl": "2.25rem",
      },
    },
  },
  plugins: [],
};

export default config;
