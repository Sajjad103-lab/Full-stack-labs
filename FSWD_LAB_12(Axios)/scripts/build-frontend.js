require('dotenv').config();
require('esbuild').buildSync({
  entryPoints: ['public/js/app.js'],
  outfile: 'public/js/app.bundle.js',
  bundle: true,
  format: 'esm',
  minify: true,
  define: {
    'import.meta.env.VITE_API_URL': JSON.stringify(process.env.VITE_API_URL || '/api'),
  },
});
