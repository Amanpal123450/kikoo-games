
const GAME_ID = "chess-masters";

const MILESTONE_INTERVAL = 5;

// =====================================
// SEND CALLBACK TO KIKOO
// =====================================

export function sendToKikoo(event, data = {}) {

  const message = {
    event,
    gameId: GAME_ID,
    timestamp: Date.now(),
    data,
  };

  console.log("[KIKOO EVENT]", event, message);

  try {

    window.ReactNativeWebView?.postMessage(
      JSON.stringify(message)
    );

  } catch (error) {

    console.error("Kikoo Bridge Error:", error);
  }

  try {

    window.dispatchEvent(
      new CustomEvent("kikoo:event", {
        detail: message,
      })
    );

  } catch {}

  return message;
}


// =====================================
// CHESS SESSION
// =====================================

export class ChessMastersKikooSession {

  constructor() {

    this.active = false;

    this.sessionId = null;

    this.nextMilestone = MILESTONE_INTERVAL;

    this.latestProgress = {};
  }


  // GAME START

  start(data = {}) {

    if (this.active) return;

    this.active = true;

    this.sessionId = crypto.randomUUID();

    this.nextMilestone = MILESTONE_INTERVAL;

    this.latestProgress = { ...data };

    sendToKikoo("game_start", {

      ...data,

      sessionId: this.sessionId,

    });
  }


  // GAME PROGRESS

  progress(data = {}) {

    if (!this.active) return;

    const moves = data.moves;

    if (
      !Number.isInteger(moves) ||
      moves < 0
    ) {
      return;
    }

    this.latestProgress = {
      ...this.latestProgress,
      ...data,
    };

    while (moves >= this.nextMilestone) {

      const milestone = this.nextMilestone;

      this.nextMilestone += MILESTONE_INTERVAL;

      sendToKikoo("milestone_reached", {

        ...this.latestProgress,

        sessionId: this.sessionId,

        milestone,

        milestoneType: "moves",

      });
    }
  }


  // GAME OVER

  finish(data = {}) {

    if (!this.active) return;

    this.progress(data);

    this.active = false;

    sendToKikoo("game_over", {

      ...this.latestProgress,

      ...data,

      sessionId: this.sessionId,

      outcome: data.outcome ?? "unknown",

    });
  }
}
