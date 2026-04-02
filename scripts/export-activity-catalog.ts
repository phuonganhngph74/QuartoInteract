import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { lectureActivityCatalog } from "../src/shared/activity-catalog.js";

const currentFilePath = fileURLToPath(import.meta.url);
const currentDirectoryPath = path.dirname(currentFilePath);
const projectRootPath = path.resolve(currentDirectoryPath, "..");

const generatedDirectoryPath = path.join(
  projectRootPath,
  "src",
  "slides",
  "_generated",
);

const generatedFilePath = path.join(
  generatedDirectoryPath,
  "activity-catalog.json",
);

await mkdir(generatedDirectoryPath, { recursive: true });

await writeFile(
  generatedFilePath,
  `${JSON.stringify(lectureActivityCatalog, null, 2)}\n`,
  "utf8",
);

console.log(
  `[QuartoInteract] Exported declarative activity catalog to ${generatedFilePath}`,
);
