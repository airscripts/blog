let stage: CanvasRenderingContext2D | undefined;

export function createCanvas(width: number, height: number): CanvasRenderingContext2D {
  const canvas = document.createElement("canvas");

  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");

  if (!context) throw new Error("This browser cannot draw on a canvas.");

  return context;
}

/** Draws PIXELS over what CONTEXT holds. Image data alone would erase what is behind them. */
export function stamp(
  context: CanvasRenderingContext2D,
  pixels: ImageData,
  left: number,
  top: number,
) {
  const { width, height } = pixels;

  stage ??= createCanvas(width, height);

  const { canvas } = stage;

  if (canvas.width < width || canvas.height < height) {
    canvas.width = Math.max(canvas.width, width);
    canvas.height = Math.max(canvas.height, height);
  }

  stage.clearRect(0, 0, canvas.width, canvas.height);
  stage.putImageData(pixels, 0, 0);
  context.drawImage(canvas, 0, 0, width, height, Math.round(left), Math.round(top), width, height);
}
