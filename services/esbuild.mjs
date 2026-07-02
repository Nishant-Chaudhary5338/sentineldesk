// Bundle each Lambda handler into dist/<name>/index.js (CJS) for zipping by Terraform.
import { build } from "esbuild";
import { mkdirSync, writeFileSync } from "node:fs";

const HANDLERS = ["pindrop-score", "create-call", "list-calls", "queue-writer"];

for (const name of HANDLERS) {
  mkdirSync(`dist/${name}`, { recursive: true });
  await build({
    entryPoints: [`src/handlers/${name}.ts`],
    outfile: `dist/${name}/index.js`,
    bundle: true,
    platform: "node",
    target: "node20",
    format: "cjs",
    minify: true,
    // aws-sdk v3 is provided by the Lambda runtime — don't bundle it.
    external: ["@aws-sdk/*"],
  });
  // services/ is "type":"module"; mark each bundle dir as CJS so index.js is read as CommonJS.
  writeFileSync(`dist/${name}/package.json`, JSON.stringify({ type: "commonjs" }));
  console.log(`bundled ${name}`);
}
