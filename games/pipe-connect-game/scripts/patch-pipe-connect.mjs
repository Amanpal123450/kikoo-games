
import fs from "node:fs";
import path from "node:path";
import { parse } from "acorn";
import * as walk from "acorn-walk";

const dir = "node_modules/nayan-games/lib/web";

const MARKER = "__KIKOO_PIPE_CONNECT_V1__";

if (!fs.existsSync(dir)) {
  throw new Error("Nayan Games not installed");
}

const candidates = [];

for (const file of fs.readdirSync(dir)) {
  if (!file.endsWith(".js")) continue;

  const filePath = path.join(dir, file);
  const source = fs.readFileSync(filePath, "utf8");

  if (source.includes(MARKER)) {
    console.log("Pipe Connect already patched");
    process.exit(0);
  }

  if (
    source.includes("onTurn") &&
    source.includes("wet")
  ) {
    candidates.push({ filePath, source });
  }
}

const requiredKeys = [
  "world",
  "grid",
  "wet",
  "size",
  "phase",
  "score",
  "time",
  "won",
  "onPhase",
  "onTurn",
];

function keyName(property) {
  return property?.name ?? property?.value;
}

const matches = [];

for (const candidate of candidates) {
  const ast = parse(candidate.source, {
    ecmaVersion: "latest",
    sourceType: "module",
  });

  walk.simple(ast, {
    ObjectExpression(node) {
      const keys = node.properties.map(
        (property) => keyName(property.key)
      );

      if (
        requiredKeys.every(
          (key) => keys.includes(key)
        )
      ) {
        matches.push({
          ...candidate,
          ast,
          node,
        });
      }
    },
  });
}

if (matches.length !== 1) {
  throw new Error(
    "Unsupported Pipe Connect bundle. " +
    "Matching game objects: " +
    matches.length
  );
}

const {
  filePath,
  source,
  ast,
  node,
} = matches[0];


// ========================================
// FIND RESET FUNCTION
// ========================================

const resets = [];

walk.ancestor(ast, {
  CallExpression(call, ancestors) {
    const callee = call.callee;

    if (
      callee.type !== "MemberExpression" ||
      keyName(callee.property) !== "onPhase" ||
      call.arguments[0]?.value !== "ready"
    ) {
      return;
    }

    const receiver = callee.object;

    if (receiver.type !== "Identifier") return;

    const fn = [...ancestors].reverse().find(
      (item) =>
        [
          "FunctionDeclaration",
          "FunctionExpression",
          "ArrowFunctionExpression",
        ].includes(item.type)
    );

    if (
      !fn ||
      fn.body.type !== "BlockStatement" ||
      fn.params[0]?.name !== receiver.name
    ) {
      return;
    }

    const fields = new Set();

    walk.simple(fn.body, {
      AssignmentExpression(assignment) {
        const left = assignment.left;

        if (
          left.type === "MemberExpression" &&
          left.object.name === receiver.name
        ) {
          fields.add(keyName(left.property));
        }
      },
    });

    if (
      fields.has("grid") &&
      fields.has("wet") &&
      fields.has("phase")
    ) {
      resets.push({
        position: fn.body.start + 1,
        receiver: receiver.name,
      });
    }
  },
});

if (resets.length !== 1) {
  throw new Error(
    "Pipe Connect reset function not identified: " +
    resets.length
  );
}


// ========================================
// ADD ENGINE CALLBACK HOOKS
// ========================================

const originalObject = source.slice(
  node.start,
  node.end
);

const patchedObject = `
(function(g) {

  /* ${MARKER} */

  function emit(type) {

    try {
      if (typeof window === "undefined") return;

      const data = {
        score: g.score,
        timeRemaining: g.time,
        connectedPipes: Math.max(
          0,
          g.wet.size - 1
        ),
        gridSize: g.size,
        totalCells: g.size * g.size,
        won: g.won,
        phase: g.phase
      };

      window.dispatchEvent(
        new CustomEvent("kikoo:pipe-engine", {
          detail: { type, data }
        })
      );

    } catch (error) {
      console.error("Pipe callback error", error);
    }
  }

  Object.defineProperty(g, "__kikooPipeEmit", {
    value: emit,
    configurable: true
  });

  function hook(name, callback) {

    let original = g[name];

    const wrapped = function(...args) {

      callback(...args);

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

  hook("onPhase", function(phase) {

    if (phase === "playing") {
      emit("start");
    }

    if (phase === "over") {
      emit("finish");
    }
  });

  hook("onTurn", function() {
    emit("progress");
  });

  return g;

})(${originalObject})
`;

const reset = resets[0];

const resetCode = `
if (${reset.receiver}.phase === "playing") {
  ${reset.receiver}.__kikooPipeEmit?.("cancel");
}
`;

const edits = [
  {
    start: node.start,
    end: node.end,
    replacement: patchedObject,
  },
  {
    start: reset.position,
    end: reset.position,
    replacement: resetCode,
  },
].sort((a, b) => b.start - a.start);

let patched = source;

for (const edit of edits) {
  patched =
    patched.slice(0, edit.start) +
    edit.replacement +
    patched.slice(edit.end);
}

// Validate JavaScript before writing
parse(patched, {
  ecmaVersion: "latest",
  sourceType: "module",
});

fs.writeFileSync(filePath, patched, "utf8");

console.log("PATCH SUCCESS:", filePath);
console.log("Pipe Connect start hook ready");
console.log("Pipe Connect progress hook ready");
console.log("Pipe Connect finish hook ready");
console.log("Pipe Connect cancel hook ready");
