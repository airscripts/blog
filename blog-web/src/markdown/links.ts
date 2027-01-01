import { defineHastPlugin } from "satteri";

/** A link that leaves the blog opens in a new tab, and says so to a screen reader. */
export const links = defineHastPlugin({
  name: "links",

  element: {
    filter: ["a"],

    visit(node, context) {
      const address = String(node.properties.href ?? "");

      if (!/^https?:/.test(address)) return;

      context.setProperty(node, "target", "_blank");
      context.setProperty(node, "rel", "noopener");
      context.setProperty(node, "ariaDescribedBy", "away");
    },
  },
});
