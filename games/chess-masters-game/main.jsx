
import React, {
  useEffect,
  useRef,
  useState,
} from "react";

import { createRoot } from "react-dom/client";

import {
  DEFAULT_GAME_SETTINGS,
  loadGameComponent,
} from "nayan-games/services";

import {
  ChessMastersKikooSession,
} from "./src/kikoo.js";


// LOAD CHESS GAME

const Game = loadGameComponent("chess-masters");


function App() {

  const session = useRef(
    new ChessMastersKikooSession()
  );

  const [settings, setSettings] = useState({

    ...DEFAULT_GAME_SETTINGS,

    theme: "light",

  });


  // =====================================
  // RECEIVE ACTUAL GAME ENGINE CALLBACKS
  // =====================================

  useEffect(() => {

    const handleEngineEvent = (event) => {

      const { type, data } =
        event.detail ?? {};

      if (!data) return;

      switch (type) {

        case "start":

          session.current.start(data);

          break;


        case "progress":

          session.current.progress(data);

          break;


        case "finish":

          session.current.finish(data);

          break;


        default:

          break;
      }
    };


    window.addEventListener(
      "kikoo:chess-engine",
      handleEngineEvent
    );


    return () => {

      window.removeEventListener(
        "kikoo:chess-engine",
        handleEngineEvent
      );
    };

  }, []);


  return (

    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        outline: "none",
      }}
    >

      <Game

        settings={{
          ...settings,
          offset: 0,
        }}

        onSettingsChange={setSettings}

        onPlayingChange={(playing) => {

          console.log(
            "[CHESS PLAYING]",
            playing
          );
        }}

        onEndGame={(result) => {

          console.log(
            "[CHESS RESULT]",
            result
          );
        }}

      />


      <button

        onClick={() =>
          setSettings((s) => ({

            ...s,

            isVisible: true,

            anchor: {
              top: 60,
              right: 16,
            },

          }))
        }

        style={{

          position: "absolute",

          top: 16,

          right: 16,

          zIndex: 10,

          padding: "10px 16px",

          borderRadius: 8,

        }}
      >

        Settings

      </button>

    </div>

  );
}

createRoot(
  document.getElementById("root")
).render(<App />);
