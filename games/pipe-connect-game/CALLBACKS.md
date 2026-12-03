# Car Racing → Kikoo callbacks

`src/kikoo.js` owns the message format. `main.jsx` passes the callback props to
the game. The local patch script adds two host hooks to the bundled Car Racing
component because its published API only exposes `onEndGame`.

Events sent to `window.ReactNativeWebView.postMessage`:

- `game_start`: when the player presses Start Game.
- `milestone_reached`: every 100m, with score, distance and lives.
- `game_over`: win, lose or cancel, with final score, distance, lives and the
  same session ID.

Browser testing:

```js
window.addEventListener('kikoo:event', event => console.log(event.detail));
```

Run `npm install` after a fresh checkout so `postinstall` reapplies the local
host-hook patch. Then run `npm run dev`.

The package's public API already supports `onEndGame`; the `onProgress` hook is
a local patch in this launcher. If you move the game into Kikoo directly, carry
the same patch into the packaged game or ask the library author to expose a
progress callback. `nayan-games` is free for non-commercial use; commercial
Kikoo use requires the author's commercial license.
