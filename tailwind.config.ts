import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        christmas: {
          cream: '#FBF5E6',      // Papel vitela marfil cálido
          parchment: '#F2E4C6',  // Pergamino envejecido
          field: '#FFFDF7',      // Fondo de campos de escritura con máximo contraste
          crimson: '#6B1212',    // Rojo oscuro lacre
          berry: '#841919',      // Rojo oscuro rubí (hover)
          pine: '#113B23',       // Verde pino profundo
          forest: '#1A5231',     // Verde pino medio
          gold: '#C89B2B',       // Dorado antiguo metálico (bordes y detalles)
          goldLight: '#F5DF9E',  // Dorado luminoso (texto sobre pino o rojo oscuro)
          goldDark: '#7A550B',   // Dorado bruñido oscuro (texto accesible sobre papel claro)
          ink: '#23170F',        // Tinta sepia muy oscura (contraste AAA > 14:1)
          sepia: '#4E3928',      // Tinta secundaria cálida (contraste AAA > 9:1)
          muted: '#6B513A',      // Notas y matasellos (contraste AA > 6:1)
        },
      },
      fontFamily: {
        sans: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
        serif: ['Georgia', 'Cambria', 'Times New Roman', 'Times', 'serif'],
      },
      boxShadow: {
        postal:
          '0 16px 38px -12px rgba(74, 48, 16, 0.24), 0 4px 12px -3px rgba(107, 18, 18, 0.10), inset 0 1px 0 rgba(255, 253, 247, 0.75)',
      },
    },
  },
  plugins: [],
};

export default config;
