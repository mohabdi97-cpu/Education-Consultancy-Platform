import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';

const output = '.vercel/output';
const functionPath = `${output}/functions/api/staging.func`;
const handler = 'index.mjs';

await rm(output, { recursive: true, force: true });
await mkdir(functionPath, { recursive: true });
await Promise.all([
  cp('dist', `${output}/static`, { recursive: true }),
  build({
    entryPoints: ['server/staging-api.ts'],
    outfile: `${functionPath}/${handler}`,
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node24',
    banner: {
      // Some bundled Blob dependencies still load Node built-ins through CommonJS.
      js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);",
    },
  }),
  writeFile(`${functionPath}/.vc-config.json`, JSON.stringify({
    runtime: 'nodejs24.x',
    handler,
    launcherType: 'Nodejs',
  })),
]);
await writeFile(`${output}/config.json`, JSON.stringify({ version: 3 }));
