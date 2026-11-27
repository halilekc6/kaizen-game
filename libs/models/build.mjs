// Builds the global-script bundle models.js (window.KMODELS) from the ES-module sources in src/.
// 'three' is mapped to the global THREE that the page loads from the CDN.
import * as esbuild from 'esbuild';
const globalThree = {
  name: 'global-three',
  setup(b) {
    b.onResolve({ filter: /^three$/ }, () => ({ path: 'three', namespace: 'gthree' }));
    b.onLoad({ filter: /.*/, namespace: 'gthree' }, () => ({ contents: 'module.exports = window.THREE;', loader: 'js' }));
  },
};
await esbuild.build({
  entryPoints: ['src/global.ts'],
  bundle: true,
  format: 'iife',
  target: 'es2018',
  outfile: 'models.js',
  plugins: [globalThree],
  banner: { js: '/* KMODELS — procedural low-poly model library for "Kaizen: Het Land van Stilstand".\n * GENERATED from src/*.ts by `npm run build` — do not edit by hand.\n * Requires Three.js r128 loaded as a global (window.THREE) before this script. */' },
  legalComments: 'none',
});
console.log('built models.js');
