/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
    '../../slices/stage/ui/components/LowerThirdOverlay.tsx',
    '../ui/src/components/ui/surface.tsx',
  ],
  theme: {
    extend: {
      fontSize: {
        caption: '0.6875rem',
      },
      colors: {
        canvas: '#09090b',
        surface: '#18181b',
        elevated: '#27272a',
        border: '#27272a',
        'border-subtle': 'rgba(255, 255, 255, 0.1)',
        foreground: '#f4f4f5',
        'foreground-strong': '#ffffff',
        accent: '#38bdf8',
        destructive: '#ef4444',
        'destructive-foreground': '#f87171',
      },
    },
  },
  plugins: [],
};
