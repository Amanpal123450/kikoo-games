
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const ROOT = fileURLToPath(
  new URL("../", import.meta.url)
);

const OUTPUT = path.join(ROOT, "dist");

const npmCli = process.env.npm_execpath;

if (!npmCli) {
  throw new Error("Run this script using npm run build");
}

// =====================================
// ALL GAMES CONFIGURATION
// =====================================

const games = [
  {
    id: "sled-surfers",
    folder: "sled-surfers-game",
  },
  {
    id: "car-racing-3d",
    folder: "car-racing-3d",
  },
  {
    id: "pipe-connect",
    folder: "pipe-connect-game",
  },
  {
    id: "chess-masters",
    folder: "chess-masters-game",
  },
];

// =====================================
// RUN NPM COMMAND
// =====================================

function runNpm(args, cwd) {
  execFileSync(
    process.execPath,
    [npmCli, ...args],
    {
      cwd,
      stdio: "inherit",
      env: process.env,
    }
  );
}

// =====================================
// BUILD ALL GAMES
// =====================================

// Remove only the old generated portal build

fs.rmSync(OUTPUT, {
  recursive: true,
  force: true,
});

fs.mkdirSync(OUTPUT, {
  recursive: true,
});

for (const game of games) {

  console.log("\n================================");
  console.log("BUILDING:", game.id);
  console.log("================================");

  const gamePath = path.join(
    ROOT,
    "games",
    game.folder
  );

  const packagePath = path.join(
    gamePath,
    "package.json"
  );

  if (!fs.existsSync(packagePath)) {
    throw new Error(
      "Missing package.json: " + game.folder
    );
  }

  const pkg = JSON.parse(
    fs.readFileSync(packagePath, "utf8")
  );

  if (!/\bvite\s+build\b/.test(
    pkg.scripts?.build ?? ""
  )) {
    throw new Error(
      "Check Vite build script: " + game.folder
    );
  }

  const lockFile = path.join(
    gamePath,
    "package-lock.json"
  );

  // Install individual game dependencies.
  // Existing postinstall patches will run.

  if (fs.existsSync(lockFile)) {

    runNpm([
      "ci",
      "--include=dev",
      "--no-audit",
      "--no-fund",
    ], gamePath);

  } else {

    runNpm([
      "install",
      "--include=dev",
      "--no-audit",
      "--no-fund",
    ], gamePath);
  }

  // Generate production build

  runNpm([
    "run",
    "build",
    "--",
    `--base=/games/${game.id}/`,
    "--outDir=dist",
  ], gamePath);

  const gameDist = path.join(
    gamePath,
    "dist"
  );

  if (!fs.existsSync(
    path.join(gameDist, "index.html")
  )) {
    throw new Error(
      "Build missing: " + game.id
    );
  }

  // Copy game build into common output

  const destination = path.join(
    OUTPUT,
    "games",
    game.id
  );

  fs.mkdirSync(destination, {
    recursive: true,
  });

  fs.cpSync(gameDist, destination, {
    recursive: true,
  });

  console.log("BUILD SUCCESS:", game.id);
}

// =====================================
// COPY PORTAL HOME PAGE
// =====================================

fs.copyFileSync(
  path.join(ROOT, "public", "index.html"),
  path.join(OUTPUT, "index.html")
);

console.log("\n================================");
console.log("ALL GAMES BUILD SUCCESS");
console.log("OUTPUT DIRECTORY: dist");
console.log("================================");
