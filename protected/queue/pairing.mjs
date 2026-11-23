import { QRCode, QRErrorCorrectLevel } from './vendor/qr-encoder.mjs';

const topicPattern = /^[A-Za-z0-9_-]{16,64}$/;
const quietZone = 4;
const pixelsPerModule = 6;

/** Render the ntfy web topic locally. The four-module margin is part of the code. */
export function renderPairingCode(canvas, topic) {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('QR drawing is unavailable in this browser.');

  // Editing a topic must never leave a scannable code for the previous topic.
  canvas.width = canvas.height = 0;
  if (typeof topic !== 'string' || !topicPattern.test(topic)) return false;

  const code = new QRCode(0, QRErrorCorrectLevel.M);
  code.addData('https://ntfy.sh/' + topic);
  code.make();

  const count = code.getModuleCount();
  const side = (count + 2 * quietZone) * pixelsPerModule;
  canvas.width = side;
  canvas.height = side;
  context.fillStyle = '#fff';
  context.fillRect(0, 0, side, side);
  context.fillStyle = '#000';
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (code.isDark(row, col)) {
        context.fillRect(
          (col + quietZone) * pixelsPerModule,
          (row + quietZone) * pixelsPerModule,
          pixelsPerModule,
          pixelsPerModule,
        );
      }
    }
  }
  return true;
}
