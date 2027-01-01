import { defineHastPlugin } from "satteri";

const HOME = "https://blog.airscript.it";

/** A link that leaves the blog opens in a new tab, and says so to a screen reader. */
export const links = defineHastPlugin({
  name: "links",

  element: {
    filter: ["a"],

    visit(node, context) {
      const address = String(node.properties.href ?? "");

      if (address.startsWith(`${HOME}/`)) {
        context.setProperty(node, "href", address.slice(HOME.length));
        return;
      }

      if (!/^https?:/.test(address)) return;

      context.setProperty(node, "target", "_blank");
      context.setProperty(node, "rel", "noopener");
      context.setProperty(node, "ariaDescribedBy", "_away");
    },
  },
});
