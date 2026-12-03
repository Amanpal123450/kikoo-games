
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
  PipeConnectKikooSession,
} from "./src/kikoo.js";


// LOAD PIPE CONNECT GAME

const Game = loadGameComponent("pipe-connect");


function App() {

  const session = useRef(
    new PipeConnectKikooSession()
  );

  const [settings, setSettings] = useState({
    ...DEFAULT_GAME_SETTINGS,
    theme: "light",
  });


  // =====================================
  // RECEIVE ACTUAL GAME ENGINE DATA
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

          session.current.finish(
            data,
            data.won ? "win" : "lose"
          );

          break;


        case "cancel":

          session.current.finish(
            data,
            "cancel"
          );

          break;


        default:
          break;
      }
    };


    window.addEventListener(
      "kikoo:pipe-engine",
      handleEngineEvent
    );


    return () => {

      window.removeEventListener(
        "kikoo:pipe-engine",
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
            "[PIPE PLAYING]",
            playing
          );
        }}

        onEndGame={(result) => {
          console.log(
            "[PIPE CONNECT RESULT]",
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
