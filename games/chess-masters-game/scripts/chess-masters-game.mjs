
import fs from "node:fs";
import path from "node:path";
import { parse } from "acorn";
import * as walk from "acorn-walk";

const dir = "node_modules/nayan-games/lib/web";

const MARKER = "__KIKOO_CHESS_V1__";

if (!fs.existsSync(dir)) {
  throw new Error("Run npm install first");
}

const requiredKeys = [
  "world",
  "camera",
  "phase",
  "position",
  "available",
  "repetitions",
  "promotion",
  "lastMove",
  "motion",
  "search",
  "result",
  "score",
  "onPhase",
  "onTurn",
  "onEvent",
];

const matches = [];

// Find actual Chess game object

for (const file of fs.readdirSync(dir)) {
  if (!file.endsWith(".js")) continue;

  const filePath = path.join(dir, file);

  const source = fs.readFileSync(
    filePath,
    "utf8"
  );

  if (
    !source.includes("repetitions") ||
    !source.includes("onEvent")
  ) {
    continue;
  }

  const ast = parse(source, {
    ecmaVersion: "latest",
    sourceType: "module",
  });

  walk.simple(ast, {
    ObjectExpression(node) {

      const keys = node.properties.map(
        (property) =>
          property.key?.name ??
          property.key?.value
      );

      if (
        requiredKeys.every(
          (key) => keys.includes(key)
        )
      ) {
        matches.push({
          filePath,
          source,
          node,
        });
      }
    },
  });
}

if (matches.length !== 1) {
  throw new Error(
    "Unsupported Chess bundle. Matches: " +
    matches.length
  );
}

const {
  filePath,
  source,
  node,
} = matches[0];

if (source.includes(MARKER)) {
  console.log("Chess already patched");
  process.exit(0);
}

const originalObject = source.slice(
  node.start,
  node.end
);

// =====================================
// CHESS GAME CALLBACK HOOKS
// =====================================

const patchedObject = `
(function(g) {

  /* ${MARKER} */

  let running = false;

  let moves = 0;
  let aiMoves = 0;

  let piecesCaptured = 0;
  let piecesLost = 0;

  let latest = {};

  function snapshot() {

    return {
      score: g.score,

      moves: moves,
      aiMoves: aiMoves,

      totalMoves: moves + aiMoves,

      piecesCaptured: piecesCaptured,
      piecesLost: piecesLost,

      playerColor: "white",

      turn:
        g.position.turn === 1
          ? "player"
          : "ai",

      phase: g.phase,

      reason: g.result?.reason ?? null
    };
  }

  function emit(type, data) {

    try {

      if (typeof window === "undefined") {
        return;
      }

      window.dispatchEvent(
        new CustomEvent("kikoo:chess-engine", {
          detail: { type, data }
        })
      );

    } catch (error) {
      console.error("Chess callback error:", error);
    }
  }

  // Preserve original engine handlers

  function hook(name, callback) {

    let original = g[name];

    const wrapped = function(...args) {

      try {
        callback(...args);
      } catch (error) {
        console.error("Chess hook error:", error);
      }

      if (typeof original === "function") {
        return original.apply(this, args);
      }
    };

    Object.defineProperty(g, name, {
      configurable: true,
      enumerable: true,

      get() {
        return wrapped;
      },

      set(handler) {
        if (handler !== wrapped) {
          original = handler;
        }
      }
    });
  }

  // ==================================
  // GAME START / FINISH / CANCEL
  // ==================================

  hook("onPhase", function(phase) {

    if (phase === "playing" && !running) {

      running = true;

      moves = 0;
      aiMoves = 0;

      piecesCaptured = 0;
      piecesLost = 0;

      latest = snapshot();

      emit("start", latest);
    }

    else if (phase === "over" && running) {

      latest = snapshot();

      running = false;

      emit("finish", {
        ...latest,

        outcome:
          g.result?.result ?? "unknown"
      });
    }

    else if (phase === "ready" && running) {

      running = false;

      emit("finish", {
        ...latest,

        phase: "ready",

        outcome: "cancel"
      });
    }
  });

  // ==================================
  // ACTUAL PLAYER AND AI MOVES
  // ==================================

  hook("onEvent", function(event) {

    if (!running) return;

    if (
      event !== "move" &&
      event !== "capture"
    ) {
      return;
    }

    const piece = g.motion?.piece;

    if (
      !Number.isInteger(piece) ||
      piece === 0
    ) {
      return;
    }

    // White pieces = Player

    if (piece > 0) {

      moves++;

      if (event === "capture") {
        piecesCaptured++;
      }
    }

    // Black pieces = AI

    else if (piece < 0) {

      aiMoves++;

      if (event === "capture") {
        piecesLost++;
      }
    }

    latest = snapshot();

    emit("progress", latest);
  });

  return g;

})(${originalObject})
`;

const patched =
  source.slice(0, node.start) +
  patchedObject +
  source.slice(node.end);

// Validate syntax before writing

parse(patched, {
  ecmaVersion: "latest",
  sourceType: "module",
});

fs.writeFileSync(
  filePath,
  patched,
  "utf8"
);

console.log("PATCH SUCCESS:", filePath);

console.log("Chess game start hook ready");

console.log("Player moves tracking ready");

console.log("AI moves tracking ready");

console.log("Captured pieces tracking ready");

console.log("Chess game over hook ready");
