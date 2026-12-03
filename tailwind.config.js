/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx,css}'],
  theme: {
    fontFamily: {
      sans: [
        '-apple-system',
        'BlinkMacSystemFont',
        'Segoe UI',
        'PingFang SC',
        'Microsoft YaHei',
        'Roboto',
        'Helvetica Neue',
        'sans-serif',
      ],
      mono: [
        'ui-monospace',
        'SF Mono',
        'JetBrains Mono',
        'Cascadia Mono',
        'Menlo',
        'Consolas',
        'monospace',
      ],
    },
    extend: {
      // Graphite ramp. Volt is reserved for the routes you ran:
      // map tracks, the selected year and the selected run.
      colors: {
        page: '#141415',
        card: '#19191b',
        raised: '#232325',
        fg: '#ededed',
        fg2: '#a1a1a6',
        fg3: '#85858b',
        line: 'rgba(237, 237, 237, 0.08)',
        volt: '#e0ed5e',
      },
    },
  },
  plugins: [],
};
