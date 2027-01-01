/** Paints whole pixels only, so that nothing in a picture is ever blurred. */
export class Brush {
  constructor(readonly context: CanvasRenderingContext2D) {}

  set color(color: string) {
    this.context.fillStyle = color;
  }

  /** A block of pixels around the nearest place, never thinner than one. */
  dot(x: number, y: number, width = 1, height = 1) {
    this.context.fillRect(
      Math.round(x),
      Math.round(y),
      Math.round(width) || 1,
      Math.round(height) || 1,
    );
  }

  disc(centerX: number, centerY: number, radius: number, color: string) {
    this.color = color;

    for (let y = -radius; y <= radius; y += 1) {
      const half = Math.floor(Math.sqrt(Math.max(0, radius * radius + radius * 0.6 - y * y)));

      this.dot(centerX - half, centerY + y, half * 2 + 1);
    }
  }

  /** Runs PAINT with everything half transparent. */
  faded(opacity: number, paint: () => void) {
    const before = this.context.globalAlpha;

    this.context.globalAlpha = before * opacity;
    paint();
    this.context.globalAlpha = before;
  }
}

/** Two tones meet in one narrow checkerboard, never in speckles. AMOUNT runs from 0 to 1. */
export const isDithered = (amount: number, x: number, y: number) =>
  amount > 0.64 || (amount > 0.36 && ((x + y) & 1) === 0);
