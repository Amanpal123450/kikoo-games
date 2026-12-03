
const GAME_ID = "pipe-connect";

const MILESTONE_INTERVAL = 3;


// ========================================
// SEND CALLBACK TO KIKOO
// ========================================

export function sendToKikoo(event, data = {}) {

  const message = {
    event,
    gameId: GAME_ID,
    timestamp: Date.now(),
    data,
  };

  console.log(
    "[KIKOO EVENT]",
    event,
    message
  );

  try {
    window.ReactNativeWebView?.postMessage(
      JSON.stringify(message)
    );
  } catch (error) {
    console.error("Kikoo WebView Error:", error);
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


// ========================================
// PIPE CONNECT SESSION
// ========================================

export class PipeConnectKikooSession {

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

    this.latestProgress = { ...data };

    const initialPipes =
      data.connectedPipes ?? 0;

    // Don't reward pipes that were already
    // connected when the puzzle started.

    this.nextMilestone =
      (
        Math.floor(
          initialPipes / MILESTONE_INTERVAL
        ) + 1
      ) * MILESTONE_INTERVAL;

    sendToKikoo("game_start", {
      ...data,
      sessionId: this.sessionId,
    });
  }


  // GAME PROGRESS

  progress(data = {}) {

    if (!this.active) return;

    const connectedPipes = data.connectedPipes;

    if (
      !Number.isInteger(connectedPipes) ||
      connectedPipes < 0
    ) {
      return;
    }

    this.latestProgress = {
      ...this.latestProgress,
      ...data,
    };

    while (
      connectedPipes >= this.nextMilestone
    ) {

      const milestone = this.nextMilestone;

      this.nextMilestone += MILESTONE_INTERVAL;

      sendToKikoo("milestone_reached", {
        ...this.latestProgress,

        sessionId: this.sessionId,

        milestone,

        milestoneType: "connected_pipes",
      });
    }
  }


  // GAME OVER

  finish(data = {}, outcome) {

    if (!this.active) return;

    this.progress(data);

    this.active = false;

    sendToKikoo("game_over", {
      ...this.latestProgress,
      ...data,

      sessionId: this.sessionId,

      outcome:
        outcome ??
        (data.won ? "win" : "lose"),
    });
  }
}
