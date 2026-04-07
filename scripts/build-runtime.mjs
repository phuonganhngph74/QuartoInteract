import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { build, context } from "esbuild";

const currentFilePath = fileURLToPath(import.meta.url);
const currentDirectoryPath = path.dirname(currentFilePath);
const projectRootPath = path.resolve(currentDirectoryPath, "..");
const outputDirectoryPath = path.join(projectRootPath, "dist", "public", "runtime");

const watchModeEnabled = process.argv.includes("--watch");

const sharedBuildOptions = {
  entryPoints: [
    path.join(projectRootPath, "public", "runtime", "lecture-runtime.ts"),
    path.join(projectRootPath, "public", "runtime", "teacher-dashboard.ts"),
    path.join(projectRootPath, "public", "runtime", "home-lesson-picker.ts"),
  ],
  outdir: outputDirectoryPath,
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  sourcemap: true,
  logLevel: "info",
};

await mkdir(outputDirectoryPath, { recursive: true });

if (watchModeEnabled) {
  const buildContext = await context(sharedBuildOptions);
  await buildContext.watch();
  console.log("Runtime bundler watching for changes...");
} else {
  await build(sharedBuildOptions);
}
