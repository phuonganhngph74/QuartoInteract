import fs from "node:fs";
import path from "node:path";

export function resolveProjectRootPath(startDirectoryPath: string): string {
  let candidateDirectoryPath = startDirectoryPath;

  while (true) {
    if (fs.existsSync(path.join(candidateDirectoryPath, "package.json"))) {
      return candidateDirectoryPath;
    }

    const parentDirectoryPath = path.dirname(candidateDirectoryPath);

    if (parentDirectoryPath === candidateDirectoryPath) {
      throw new Error(
        `Unable to resolve the project root from "${startDirectoryPath}".`,
      );
    }

    candidateDirectoryPath = parentDirectoryPath;
  }
}
