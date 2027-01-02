import { mix } from "../math";
import { oval, type Point, polygon, rounded, type Shape, tube } from "../shapes";
import { between, flat, limb, type Part, plume, shade } from "./parts";
import { EMPTY, ink, LINE } from "./skins";

interface Head {
  /** Where the neck ends. */
  neck: Point;
  /** From 0, just hatched, to 1, grown. */
  grown: number;
  /** From 0, closed, to 1, wide open. */
  jaw: number;
  look: number;
  crouch: number;
  /** How far the crest rises. */
  crest: number;
  blink: boolean;
  /** A piece of the egg that the hatchling still wears. */
  shell: boolean;
}

/** The jaw up to which the mouth counts as closed. */
const CLOSED = 0.05;

/** From here on the teeth and the tongue show. */
const WIDE = 0.22;

const SPOTS = [
  [-4.4, -4.6, 2.5, "gold"],
  [3.8, -4.2, 2.8, "pink"],
  [-0.2, -8.4, 1.6, "violet"],
] as const;

interface Drawn {
  /** The inside of the mouth, which lies behind the neck. */
  behind: Part[];
  front: Part[];
  mouth: Point;
}

export function head(pose: Head): Drawn {
  const { neck, grown, jaw, look, crouch, blink } = pose;
  const aged = (young: number, adult: number) => mix(young, adult, grown);

  const originX = neck[0] + 1.6;
  const originY = neck[1] - 0.4;
  const size = aged(1.42, 1.08);
  const snout = aged(0.52, 1);

  const tilt = 0.06 + look * 0.06 - jaw * 0.16 + crouch * 0.06;
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);

  // The head has its own coordinates: x runs to the nose, y runs down. A young snout is short.
  const place = ([x, y]: Point): [number, number] => {
    const ahead = (x > 2 ? 2 + (x - 2) * snout : x) * size;
    const down = y * size;

    return [originX + ahead * cos - down * sin, originY + ahead * sin + down * cos];
  };

  const locate = (x: number, y: number): [number, number] => {
    const wide = (x - originX) / size;
    const high = (y - originY) / size;
    const ahead = wide * cos + high * sin;

    return [ahead > 2 ? 2 + (ahead - 2) / snout : ahead, high * cos - wide * sin];
  };

  const swing = jaw * 0.5;

  /** A place on the lower jaw, which turns around the cheek. */
  const hang = ([x, y]: Point): [number, number] => {
    const wide = x + 1;
    const high = y - 2.4;

    return place([
      -1 + wide * Math.cos(swing) - high * Math.sin(swing),
      2.4 + wide * Math.sin(swing) + high * Math.cos(swing),
    ]);
  };

  return {
    behind: jaw > CLOSED ? openMouth() : [],
    front: [...crest(), ...lowerJaw(), ...skull(), ...eye(), ...cap()],
    mouth: hang([13, 0.5]),
  };

  function openMouth(): Part[] {
    const inside = polygon([
      place([-1, 0.6]),
      place([8, 1]),
      place([15.4, 1.2]),
      between(place([11.4, 1.4]), hang([10.6, 3])),
      hang([14.2, 3.2]),
      hang([7, 3.6]),
      hang([-1, 4.6]),
    ]);

    const throat: Part = {
      box: inside.box,

      inkAt(x, y, dither) {
        if (!inside.contains(x, y)) return EMPTY;

        const [ahead, down] = locate(x, y);

        if (ahead < 5.5 + dither) return ink("mouth", 4);

        return ink("mouth", ahead < 9 + dither && down > 2.6 ? 3 : 2);
      },
    };

    const tongue = limb(
      [
        [...hang([1.5, 3.4]), 1.3],
        [...hang([5.5, 2.2]), 1.45],
        [...hang([9.4, 2]), 1.15],
        [...hang([12, 1.1]), 0.5],
      ],
      20,
      ({ out, normalY }) => (out > 1 ? EMPTY : ink("mouth", normalY < -0.1 ? 0 : 1)),
    );

    const cheek = limb(
      [
        [...place([0.6, 1.6]), 0.9],
        [...between(place([2.6, 2.2]), hang([2.6, 2.6])), 1.1],
        [...hang([0.8, 3.6]), 0.9],
      ],
      12,
      ({ out, normalX }) => (out > 1 ? EMPTY : ink("pink", normalX < 0 ? 3 : 4)),
    );

    return jaw > WIDE ? [throat, tongue, cheek] : [throat, cheek];
  }

  /** Separate blades that rise when it is excited. */
  function crest(): Part[] {
    const [x, y] = place([-2.6, -3.6]);

    return (
      [
        [-0.2, 15],
        [0, 20],
        [0.2, 19],
        [0.42, 14],
      ] as const
    ).map(([angle, length], index) =>
      plume(
        x + index * 0.9,
        y + 1.6 - index * 0.7,
        Math.PI + angle + pose.crest,
        length * aged(0.5, 1),
        1.55 * aged(0.9, 1),
        { dip: 0.62, bend: -0.3 },
      ),
    );
  }

  function lowerJaw(): Part[] {
    const outline: Point[] = [
      [-4, 2],
      [3, 3],
      [10, 2.7],
      [15.6, 2.4],
      [16.4, 3.3],
      [13.6, 4.5],
      [7, 5.4],
      [1, 6.2],
      [-4, 6],
    ];

    const chin = rounded(outline.map(hang));

    const jawbone: Part = {
      box: chin.box,

      inkAt(x, y) {
        if (!chin.contains(x, y)) return EMPTY;

        const [ahead, down] = locate(x, y);

        return ink("cream", down > 4.4 + swing * ahead ? 3 : 2);
      },
    };

    return jaw > WIDE ? [jawbone, ...teeth()] : [jawbone];
  }

  function teeth(): Part[] {
    const upper = [1.5, 1.2, 1.7, 1.1, 1.4, 1].map((long, index) => {
      const x = 5.4 + index * 1.75;
      const tooth = [place([x, 1.9]), place([x + 1.15, 1.9]), place([x + 0.35, 2 + long])];

      return flat("horn", index % 2, polygon(tooth));
    });

    const lower = [1, 1.25, 0.9].map((long, index) => {
      const x = 8.6 + index * 2.1;
      const tooth = [hang([x, 2.9]), hang([x + 1, 2.9]), hang([x + 0.4, 2.9 - long])];

      return flat("horn", 1, polygon(tooth));
    });

    return [...upper, ...lower];
  }

  /** The skull with its dark mask, the nostril, and a line where the closed lips meet. */
  function skull(): Part[] {
    const outline: Point[] = [
      [-6.5, -2.2],
      [-3, -5],
      [1.6, -5.9],
      [5, -5.2],
      [8.4, -3.7],
      [13, -2.9],
      [16.6, -2.2],
      [18.3, -0.4],
      [17.8, 1.7],
      [14, 2.5],
      [8, 2.9],
      [3, 3.6],
      [-1, 4.8],
      [-6, 4.4],
    ];

    const bone = rounded(outline.map(place));

    const face: Part = {
      box: bone.box,

      inkAt(x, y) {
        if (!bone.contains(x, y)) return EMPTY;

        const [ahead, down] = locate(x, y);
        const fromMask = Math.abs(down + 1.3 + Math.min(0, ahead) * 0.1);
        const maskHeight = ahead < 5 ? 2.1 : 2.1 - (ahead - 5) * 0.42;

        if (fromMask < maskHeight && ahead > -7) return ink("violet", 3);
        if (down > 1.1 + (ahead < 4 ? (4 - ahead) * 0.35 : 0)) return ink("cream", 2);
        if (down < -2.6) return ink("pink", 1);

        return ink("pink", ahead > 11 && down > -1 ? 3 : 2);
      },
    };

    const lips = tube([
      [...place([0.4, 3.3]), 0.4],
      [...place([6, 2.8]), 0.45],
      [...place([12, 2.1]), 0.45],
      [...place([17, 2]), 0.4],
    ]);

    const nostril = flat("pink", LINE, oval(...place([15.6, -0.8]), 0.75, 0.55));

    return jaw > CLOSED ? [face, nostril] : [face, flat("pink", LINE, lips), nostril];
  }

  function eye(): Part[] {
    const [x, y] = place([aged(2.4, 3), aged(-1.2, -1.7)]);
    const radius = aged(3.1, 1.9);

    if (blink) {
      const lid = tube([
        [x - radius * 0.9, y + 0.1, 0.5],
        [x, y + 0.6, 0.5],
        [x + radius * 0.9, y, 0.5],
      ]);

      return [flat("violet", 0, lid)];
    }

    const ball = oval(x, y, radius, radius * 0.95);

    const lowerHalf: Shape = {
      box: [x - radius, y, x + radius, y + radius],
      contains: (atX, atY) => atY > y + radius * 0.2 && ball.contains(atX, atY),
    };

    const parts = [
      flat("eye", LINE, oval(x, y, radius + 0.7, radius + 0.6)),
      flat("eye", 1, ball),
      flat("eye", 2, lowerHalf),
      flat("eye", LINE, oval(x + 0.5 + look * 0.5, y, radius * aged(0.62, 0.5), radius * 0.78)),
      flat("eye", 0, oval(x + 1 + look * 0.5, y - radius * 0.38, radius * 0.32, radius * 0.32)),
    ];

    if (grown > 0.5) {
      const brow = tube([
        [...place([-0.6, -3.9]), 0.5],
        [...place([3, -4]), 0.9 * grown],
        [...place([6, -2.7]), 0.45],
      ]);

      parts.push(flat("violet", 4, brow));
    }

    return parts;
  }

  function cap(): Part[] {
    if (!pose.shell) return [];

    // A grown head has its eyes further up, so the piece sits further back.
    const [x, y] = place([aged(-1.4, -4.6), aged(-3.6, -5.4)]);
    const dome = oval(x, y, 11, 10.6);

    return [
      {
        box: dome.box,
        casts: true,

        inkAt(atX, atY, dither) {
          const wide = atX - x;
          const high = atY - y;
          const brokenEdge = Math.abs(((wide + 99) % 5.4) - 2.7) - 1;

          if (!dome.contains(atX, atY) || high > brokenEdge) return EMPTY;

          const spot = SPOTS.find(([spotX, spotY, radius]) => {
            return (wide - spotX) ** 2 + (high - spotY) ** 2 < radius * radius;
          });

          return ink(spot?.[3] ?? "shell", shade((high + 5) / 7 - wide / 26 - 0.1, dither));
        },
      },
    ];
  }
}
