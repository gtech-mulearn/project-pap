// Generated from Figma "Desktop · 04 · District · Ernakulam (pilot)" (595:43769): the hero art (595:43783)
// and the four "at a glance" card illustrations, split into layers in Figma's drawing order.
// flip is the piece that turns over in 3D (04 → 04b), and its box in scene units.
// Origins are the layer's centre in the scene's own units, where its Figma motion turns or moves it.
import type { ArtScene, GlanceCardScene, GlanceKind } from "./art.types";

/** The glance card's own box (164 × 192.27 in Figma); each illustration sits inside it at x, y. */
export const GLANCE_CARD_BOX = { width: 164, height: 192.27 } as const;

export const ERNAKULAM_HERO: ArtScene = {
  width: 1184,
  height: 504.69,
  groups: [
    {
      parts: [
        {
          src: "/art/district/ernakulam/hero-base-0.svg",
        },
      ],
    },
    {
      parts: [
        {
          src: "/art/district/ernakulam/hero-birds-1.svg",
        },
      ],
      name: "birds",
      motion: "birds",
      origin: [357.96, 11.43],
    },
    {
      parts: [
        {
          src: "/art/district/ernakulam/hero-base-2.svg",
        },
      ],
    },
    {
      parts: [
        {
          src: "/art/district/ernakulam/hero-waves1-3.svg",
        },
      ],
      name: "waves1",
      motion: "waveLeft",
      origin: [631.17, 360.88],
    },
    {
      parts: [
        {
          src: "/art/district/ernakulam/hero-waves2-4.svg",
        },
      ],
      name: "waves2",
      motion: "waveRight",
      origin: [685.39, 398.25],
    },
    {
      parts: [
        {
          src: "/art/district/ernakulam/hero-base-5.svg",
        },
      ],
    },
    {
      parts: [
        {
          src: "/art/district/ernakulam/hero-arm1-6.svg",
        },
      ],
      name: "arm1",
      motion: "net",
      origin: [304.62, 139.16],
    },
    {
      parts: [
        {
          src: "/art/district/ernakulam/hero-base-7.svg",
        },
      ],
    },
    {
      parts: [
        {
          src: "/art/district/ernakulam/hero-arm2-8.svg",
        },
      ],
      name: "arm2",
      motion: "net",
      origin: [604.59, 165.74],
    },
    {
      parts: [
        {
          src: "/art/district/ernakulam/hero-base-9.svg",
        },
      ],
    },
    {
      parts: [
        {
          src: "/art/district/ernakulam/hero-arm3-10.svg",
        },
      ],
      name: "arm3",
      motion: "net",
      origin: [849.55, 221.42],
    },
    {
      parts: [
        {
          src: "/art/district/ernakulam/hero-base-11.svg",
        },
      ],
    },
  ],
};

export const GLANCE_SCENES: Record<GlanceKind, GlanceCardScene> = {
  people: {
    width: 115.7,
    height: 129.83,
    groups: [
      {
        parts: [
          {
            src: "/art/district/ernakulam/people-base-0.svg",
          },
        ],
      },
      {
        parts: [
          {
            src: "/art/district/ernakulam/people-woman-1.svg",
          },
          {
            name: "womanArmRaised",
            origin: [38.94, 79.38],
            src: "/art/district/ernakulam/people-woman-womanArmRaised-2.svg",
          },
          {
            name: "womanArmLow",
            origin: [16.41, 80.73],
            src: "/art/district/ernakulam/people-woman-womanArmLow-3.svg",
          },
          {
            src: "/art/district/ernakulam/people-woman-4.svg",
          },
        ],
        name: "woman",
        origin: [25.76, 123.78],
      },
      {
        parts: [
          {
            src: "/art/district/ernakulam/people-man-5.svg",
          },
          {
            name: "manArmRaised",
            origin: [75.41, 80.72],
            src: "/art/district/ernakulam/people-man-manArmRaised-6.svg",
          },
          {
            name: "manArmLow",
            origin: [101.75, 82.07],
            src: "/art/district/ernakulam/people-man-manArmLow-7.svg",
          },
          {
            src: "/art/district/ernakulam/people-man-8.svg",
          },
        ],
        name: "man",
        origin: [88.79, 123.78],
      },
      {
        parts: [
          {
            src: "/art/district/ernakulam/people-sign-9.svg",
          },
          {
            face: "front",
            texts: [
              {
                key: "glance.reps.value",
                vars: {
                  count: "reps",
                },
                matrix: [1, 0, 0, 1, 47.75, 2.02],
                width: 20,
                height: 37,
                size: 33.63,
                center: true,
                tone: "ink",
              },
            ],
          },
          {
            face: "back",
            texts: [
              {
                key: "glance.reps.mp",
                vars: {
                  count: "mp",
                },
                matrix: [1, 0, 0, 1, 46.41, 8.07],
                width: 23,
                height: 13,
                size: 11.44,
                center: true,
                tone: "ink",
              },
              {
                key: "glance.reps.mla",
                vars: {
                  count: "mla",
                },
                matrix: [1, 0, 0, 1, 39.02, 22.87],
                width: 35.99,
                height: 13,
                size: 11.44,
                center: true,
                tone: "ink",
              },
            ],
          },
        ],
        name: "sign",
        motion: "bobSign",
        origin: [57.85, 22.2],
      },
    ],
    x: 24.14,
    y: 16.77,
    flip: {
      group: "sign",
      box: [28.25, 0, 59.19, 44.4],
    },
  },
  papers: {
    width: 111.67,
    height: 139.08,
    groups: [
      {
        parts: [
          {
            src: "/art/district/ernakulam/papers-base-0.svg",
          },
        ],
      },
      {
        parts: [
          {
            src: "/art/district/ernakulam/papers-file1-1.svg",
          },
        ],
        name: "file1",
        origin: [55.1, 124.33],
      },
      {
        parts: [
          {
            src: "/art/district/ernakulam/papers-file2-2.svg",
          },
        ],
        name: "file2",
        origin: [57.29, 116.24],
      },
      {
        parts: [
          {
            src: "/art/district/ernakulam/papers-file3-3.svg",
          },
        ],
        name: "file3",
        origin: [55.06, 108.21],
      },
      {
        parts: [
          {
            src: "/art/district/ernakulam/papers-file4-4.svg",
          },
        ],
        name: "file4",
        origin: [57.25, 100.09],
      },
      {
        parts: [
          {
            src: "/art/district/ernakulam/papers-file5-5.svg",
          },
        ],
        name: "file5",
        origin: [55.13, 92.02],
      },
      {
        parts: [
          {
            src: "/art/district/ernakulam/papers-file6-6.svg",
          },
        ],
        name: "file6",
        origin: [57.29, 83.96],
      },
      {
        parts: [
          {
            src: "/art/district/ernakulam/papers-file7-7.svg",
          },
        ],
        name: "file7",
        origin: [60.54, 78.54],
      },
      {
        parts: [
          {
            src: "/art/district/ernakulam/papers-file8-8.svg",
          },
        ],
        name: "file8",
        origin: [50.45, 69.8],
      },
      {
        parts: [
          {
            src: "/art/district/ernakulam/papers-stack-9.svg",
          },
          {
            face: "front",
            texts: [
              {
                key: "glance.works.value",
                vars: {
                  count: "works",
                },
                matrix: [1, -0.06, 0.06, 1, 28.44, 20.25],
                width: 48.01,
                height: 34,
                size: 30.94,
                center: true,
                tone: "ink",
              },
            ],
          },
          {
            face: "front",
            src: "/art/district/ernakulam/papers-stack-front-10.svg",
          },
          {
            face: "back",
            texts: [
              {
                key: "glance.works.back1",
                matrix: [1, -0.06, 0.06, 1, 12.59, 25.97],
                width: 84,
                height: 11,
                size: 10.09,
                center: true,
                tone: "ink",
              },
              {
                key: "glance.works.back2",
                vars: {
                  count: "seats",
                },
                matrix: [1, -0.06, 0.06, 1, 23.48, 38.78],
                width: 62,
                height: 11,
                size: 10.09,
                center: true,
                tone: "ink",
              },
              {
                key: "glance.works.back3",
                vars: {
                  name: "district",
                },
                matrix: [1, -0.06, 0.06, 1, 25.31, 52.14],
                width: 60,
                height: 11,
                size: 10.09,
                center: true,
                tone: "ink",
              },
            ],
          },
          {
            src: "/art/district/ernakulam/papers-stack-11.svg",
          },
        ],
        name: "stack",
        motion: "sway",
        origin: [55.16, 35.57],
      },
    ],
    x: 25.48,
    y: 6.17,
    flip: {
      group: "stack",
      box: [8.07, 0, 94.18, 71.14],
    },
  },
  bag: {
    width: 132.52,
    height: 126.03,
    groups: [
      {
        parts: [
          {
            src: "/art/district/ernakulam/bag-base-0.svg",
          },
        ],
      },
      {
        parts: [
          {
            src: "/art/district/ernakulam/bag-coins-1.svg",
          },
          {
            texts: [
              {
                key: "glance.rupee",
                optional: "funds",
                matrix: [0.97, -0.24, 0.24, 0.97, 27.17, 10.87],
                width: 5,
                height: 10,
                size: 9.42,
                center: true,
                tone: "note",
              },
            ],
          },
          {
            src: "/art/district/ernakulam/bag-coins-2.svg",
          },
          {
            texts: [
              {
                key: "glance.rupee",
                optional: "funds",
                matrix: [0.99, 0.1, -0.1, 0.99, 46.55, 6.9],
                width: 5,
                height: 10,
                size: 9.42,
                center: true,
                tone: "note",
              },
            ],
          },
          {
            src: "/art/district/ernakulam/bag-coins-3.svg",
          },
          {
            texts: [
              {
                key: "glance.rupee",
                optional: "funds",
                matrix: [0.91, 0.41, -0.41, 0.91, 68.05, 6.01],
                width: 5,
                height: 10,
                size: 9.42,
                center: true,
                tone: "note",
              },
            ],
          },
        ],
        name: "coins",
        motion: "bobCoins",
        origin: [50.04, 22.15],
      },
      {
        parts: [
          {
            src: "/art/district/ernakulam/bag-base-4.svg",
          },
          {
            texts: [
              {
                key: "glance.rupee",
                optional: "funds",
                matrix: [1, 0, 0, 1, 32.96, 60.78],
                width: 20,
                height: 41,
                size: 37.67,
                center: true,
                tone: "bag",
              },
            ],
          },
          {
            src: "/art/district/ernakulam/bag-base-5.svg",
          },
        ],
      },
      {
        parts: [
          {
            src: "/art/district/ernakulam/bag-tag-6.svg",
          },
          {
            face: "front",
            texts: [
              {
                key: "glance.funds.value",
                vars: {
                  amount: "funds",
                },
                matrix: [0.99, -0.12, 0.12, 0.99, 68.42, 70.63],
                width: 49.01,
                height: 18,
                size: 16.82,
                center: true,
                tone: "ink",
              },
              {
                key: "glance.crore",
                optional: "funds",
                matrix: [0.99, -0.12, 0.12, 0.99, 84.98, 88],
                width: 21,
                height: 8,
                size: 7.06,
                center: true,
                tone: "emphasis",
              },
            ],
          },
          {
            face: "back",
            texts: [
              {
                key: "glance.funds.back1",
                vars: {
                  count: "mla",
                },
                matrix: [0.99, -0.12, 0.12, 0.99, 81.47, 70.18],
                width: 26,
                height: 9,
                size: 8.41,
                center: true,
                tone: "ink",
              },
              {
                key: "glance.funds.back2",
                optional: "mlaFunds",
                vars: {
                  amount: "mlaFunds",
                },
                matrix: [0.99, -0.12, 0.12, 0.99, 78.7, 80.69],
                width: 35,
                height: 9,
                size: 8.41,
                center: true,
                tone: "ink",
              },
              {
                key: "glance.funds.back3",
                optional: "mpFunds",
                vars: {
                  amount: "mpFunds",
                },
                matrix: [0.99, -0.12, 0.12, 0.99, 77.92, 90.94],
                width: 38,
                height: 9,
                size: 8.41,
                center: true,
                tone: "ink",
              },
            ],
          },
        ],
        name: "tag",
        motion: "swing",
        origin: [93.84, 78.27],
      },
    ],
    x: 22.8,
    y: 19.21,
    flip: {
      group: "tag",
      box: [55.16, 51.37, 77.36, 53.8],
    },
  },
  hand: {
    width: 138.57,
    height: 110.32,
    groups: [
      {
        parts: [
          {
            src: "/art/district/ernakulam/hand-star-0.svg",
          },
        ],
        name: "star",
        motion: "sparkle",
        origin: [110.32, 10.76],
      },
      {
        parts: [
          {
            src: "/art/district/ernakulam/hand-base-1.svg",
          },
        ],
      },
      {
        parts: [
          {
            src: "/art/district/ernakulam/hand-palm-2.svg",
          },
          {
            name: "coin",
            origin: [61.88, 63.23],
            src: "/art/district/ernakulam/hand-palm-coin-3.svg",
          },
          {
            texts: [
              {
                key: "glance.rupee",
                optional: "plan",
                matrix: [1, 0, 0, 1, 57.85, 53.81],
                width: 8,
                height: 16,
                size: 14.8,
                center: true,
                tone: "coin",
              },
            ],
          },
        ],
        name: "palm",
        motion: "bobPalm",
        origin: [49.1, 68.61],
      },
      {
        parts: [
          {
            src: "/art/district/ernakulam/hand-tag-4.svg",
          },
          {
            face: "front",
            texts: [
              {
                key: "glance.plan.value",
                vars: {
                  amount: "plan",
                },
                matrix: [0.99, -0.12, 0.12, 0.99, 80.33, 57.63],
                width: 38,
                height: 20,
                size: 18.16,
                center: true,
                tone: "ink",
              },
              {
                key: "glance.crore",
                optional: "plan",
                matrix: [0.99, -0.12, 0.12, 0.99, 91.71, 77],
                width: 21,
                height: 8,
                size: 7.06,
                center: true,
                tone: "emphasis",
              },
            ],
          },
          {
            face: "back",
            texts: [
              {
                key: "glance.plan.back1",
                matrix: [0.99, -0.12, 0.12, 0.99, 87.16, 58.97],
                width: 28,
                height: 10,
                size: 8.74,
                center: true,
                tone: "ink",
              },
              {
                key: "glance.plan.back2",
                matrix: [0.99, -0.12, 0.12, 0.99, 85.05, 69.39],
                width: 35,
                height: 10,
                size: 8.74,
                center: true,
                tone: "ink",
              },
              {
                key: "glance.plan.back3",
                vars: {
                  count: "seats",
                },
                matrix: [0.99, -0.12, 0.12, 0.99, 89.95, 78.96],
                width: 27,
                height: 10,
                size: 8.74,
                center: true,
                tone: "ink",
              },
            ],
          },
        ],
        name: "tag",
        motion: "swingSlow",
        origin: [101.57, 69.29],
      },
    ],
    x: 10.69,
    y: 26.19,
    flip: {
      group: "tag",
      box: [64.57, 44.39, 74, 49.79],
    },
  },
};

/** Figma 595:44368: the gold coin in the hand card, reused for the coin spill. */
export const COIN_SPRITE = {
  src: "/art/district/ernakulam/coin.svg",
  width: 22.87,
  height: 22.875,
} as const;
