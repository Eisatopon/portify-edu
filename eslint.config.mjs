import nextVitals from 'eslint-config-next/core-web-vitals';

const config = [
  ...nextVitals,
  {
    rules: {
      // Reading localStorage after mount (theme, favourites, reading history) is
      // done with setState inside an effect on purpose, to avoid hydration
      // mismatches. Keep it visible as a warning rather than a build-stopper.
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
  { ignores: ['.next/**', 'node_modules/**', 'public/**', 'scripts/**', 'src/data/**'] },
];

export default config;
