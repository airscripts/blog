/** PICTURE as the answer to a request for a PNG file. */
export const answerPicture = (picture: Buffer) =>
  new Response(new Uint8Array(picture), { headers: { "Content-Type": "image/png" } });
