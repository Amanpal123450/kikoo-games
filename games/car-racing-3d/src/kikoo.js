export function sendToKikoo(event, data = {}) {
  const message = { event, gameId: 'car-racing-3d', timestamp: Date.now(), data };
  console.log('[KIKOO EVENT]', event, message);
  try { window.ReactNativeWebView?.postMessage(JSON.stringify(message)); } catch {}
  try { window.dispatchEvent(new CustomEvent('kikoo:event', { detail: message })); } catch {}
  return message;
}

export class CarRacingKikooSession {
  constructor() { this.active = false; this.nextMilestone = 100; }
  start() {
    if (this.active) return;
    this.active = true;
    this.sessionId = crypto.randomUUID();
    this.nextMilestone = 100;
    sendToKikoo('game_start', { sessionId: this.sessionId, score: 0, distance: 0, distanceUnit: 'm', lives: 3 });
  }
  progress({ score = 0, distance = 0, lives = 3 } = {}) {
    if (!this.active) return;
    while (distance >= this.nextMilestone) {
      const milestone = this.nextMilestone;
      this.nextMilestone += 100;
      sendToKikoo('milestone_reached', { sessionId: this.sessionId, milestone, milestoneType: 'distance', score: Math.floor(score), distance: Math.floor(distance), distanceUnit: 'm', lives });
    }
  }
  finish({ status = 'cancel', score = 0, distance = 0, lives = 0 } = {}) {
    if (!this.active) return;
    this.progress({ score, distance, lives });
    this.active = false;
    sendToKikoo('game_over', { sessionId: this.sessionId, outcome: status, score: Math.floor(score), distance: Math.floor(distance), distanceUnit: 'm', lives });
  }
}
