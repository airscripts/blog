import { defineHastPlugin } from "satteri";

/** A wide table scrolls by itself, also with the keyboard, and the page stays where it is. */
export const tables = defineHastPlugin({
  name: "tables",

  element: [
    {
      filter: ["table"],

      visit(node, context) {
        context.wrapNode(node, {
          type: "element",
          tagName: "div",
          properties: { className: ["table"], role: "region", ariaLabel: "Table", tabIndex: 0 },
          children: [],
        });
      },
    },
    {
      // The security policy allows no style in a tag, so a class says where the words stand.
      filter: ["th", "td"],

      visit(node, context) {
        const side = /text-align: (center|right)/.exec(String(node.properties.style ?? ""))?.[1];

        context.setProperty(node, "style", undefined);
        if (side) context.setProperty(node, "className", [`to-${side}`]);
      },
    },
  ],
});
