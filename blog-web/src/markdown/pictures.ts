import { defineHastPlugin } from "satteri";
import sharp from "sharp";

import { originalOf, readPicture, stemOf } from "../pictures/files.ts";
import { PAINTING_WIDTH } from "../pictures/sizes.ts";

const ORIGINALS = originalOf("");

/** A picture in a text shows its painting, which leads to the original. */
export const pictures = defineHastPlugin({
  name: "pictures",

  element: {
    filter: ["img"],

    async visit(node) {
      const address = String(node.properties.src ?? "");

      if (!address.startsWith(ORIGINALS)) {
        throw new Error(`${address} is no picture of the blog. Put it in public${ORIGINALS}.`);
      }

      if (!node.properties.alt) throw new Error(`Say what one sees in ${address}.`);

      const file = address.slice(ORIGINALS.length);
      const { width, height } = await sharp(readPicture(file)).metadata();

      return {
        type: "element",
        tagName: "a",
        properties: { className: ["picture"], href: address, dataAstroPrefetch: "false" },
        children: [
          {
            type: "element",
            tagName: "img",
            properties: {
              src: `/images/painted/${stemOf(file)}.png`,
              alt: node.properties.alt,
              width: PAINTING_WIDTH,
              height: Math.round((PAINTING_WIDTH * height) / width),
              loading: "lazy",
            },
            children: [],
          },
          {
            type: "element",
            tagName: "span",
            properties: { className: ["hide"] },
            children: [{ type: "text", value: "See The Original" }],
          },
        ],
      };
    },
  },
});
