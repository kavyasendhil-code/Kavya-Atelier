// Bundles supabase-js into public/dashboard/vendor/supabase.js so the dashboard never loads code from a CDN.
// Re-run after upgrading the package:  node scripts/vendor-supabase.mjs
import { build } from 'esbuild';
await build({ stdin: { contents: "export { createClient } from '@supabase/supabase-js';", resolveDir: process.cwd(), loader: 'js' },
  bundle: true, format: 'esm', minify: true, target: 'es2020', platform: 'browser', outfile: 'public/dashboard/vendor/supabase.js', legalComments: 'none' });
console.log('ok');
