import { Game } from './game.js';

try {
  window.ironHorizon = new Game();
} catch (error) {
  console.error(error);
  const viewport = document.getElementById('viewport');
  viewport.innerHTML = `<div style="padding:40px;color:#ff9c68;font:16px system-ui">Unable to start Iron Horizon: ${error.message}</div>`;
}
