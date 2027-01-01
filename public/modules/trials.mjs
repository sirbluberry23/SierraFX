// Six synth-only studio sessions captured on the same build and identical briefs.
export const trials = [
  {
    "id": "mug",
    "name": "Ceramic mug",
    "carbon": {
      "foleyloop": 2,
      "passes": [
        {
          "model": "gemini-4-carbon",
          "usage": {
            "promptTokenCount": 2087,
            "candidatesTokenCount": 455,
            "thoughtsTokenCount": 1122,
            "totalTokenCount": 3664
          },
          "elapsedMs": 16113
        },
        {
          "model": "gemini-4-carbon",
          "usage": {
            "promptTokenCount": 2857,
            "candidatesTokenCount": 518,
            "thoughtsTokenCount": 1597,
            "totalTokenCount": 4972
          },
          "elapsedMs": 22728
        },
        {
          "model": "gemini-4-carbon",
          "usage": {
            "promptTokenCount": 2179,
            "candidatesTokenCount": 519,
            "thoughtsTokenCount": 1796,
            "totalTokenCount": 4494
          },
          "elapsedMs": 24219
        }
      ],
      "mixNote": "The scrape sounded loud and boxy, while the porcelain rings sat detached. Softening and broadening the drag and tucking ceramic into wood unifies the impacts.",
      "prompt": "A ceramic mug slides over a rough wooden countertop, catches, then makes two distinct porcelain knocks at 0.70 and 1.02 seconds. The second is softer. Close mic, quiet kitchen. Total 1.45 seconds.",
      "model": "gemini-4-carbon",
      "note": "The catch reads as a third knock and the porcelain hits ring too thin. Softening the snag and coupling thicker ceramic knocks to wood grounds the mug.",
      "intent": "A gritty wooden drag catches briefly on the counter before tipping into a weighty porcelain and wood impact at 0.70 seconds and a quieter settle at 1.02 seconds.",
      "feedback": "",
      "selected": 2,
      "takes": [
        {
          "patch": {
            "name": "Ceramic Mug Slide Knock",
            "duration": 1.45,
            "room": 0.12,
            "drive": 0.04,
            "layers": [
              {
                "kind": "noise",
                "material": "pink",
                "motion": "scrape",
                "label": "Rough wood drag",
                "start": 0,
                "gain": 0.46,
                "attack": 0.06,
                "decay": 0.52,
                "frequency": 780,
                "endFrequency": 660,
                "q": 1.35,
                "texture": 0.86
              },
              {
                "kind": "modal",
                "material": "wood",
                "label": "Counter grain catch",
                "start": 0.54,
                "gain": 0.38,
                "attack": 0.002,
                "decay": 0.14,
                "frequency": 240,
                "endFrequency": 236,
                "q": 3,
                "texture": 0.45
              },
              {
                "kind": "modal",
                "material": "ceramic",
                "label": "First porcelain knock",
                "start": 0.7,
                "gain": 0.88,
                "attack": 0.0006,
                "decay": 0.28,
                "frequency": 1180,
                "endFrequency": 1170,
                "q": 5.2,
                "texture": 0.28
              },
              {
                "kind": "modal",
                "material": "wood",
                "label": "Wooden counter thud",
                "start": 0.701,
                "gain": 0.58,
                "attack": 0.0015,
                "decay": 0.24,
                "frequency": 195,
                "endFrequency": 192,
                "q": 3.4,
                "texture": 0.32
              },
              {
                "kind": "modal",
                "material": "ceramic",
                "label": "Second softer knock",
                "start": 1.02,
                "gain": 0.52,
                "attack": 0.0008,
                "decay": 0.32,
                "frequency": 1140,
                "endFrequency": 1132,
                "q": 4.8,
                "texture": 0.24
              }
            ]
          },
          "macros": {
            "hardness": 0.5,
            "space": 0.5,
            "tightness": 0.5
          },
          "seed": 1
        },
        {
          "patch": {
            "name": "Ceramic Mug Slide Knock",
            "duration": 1.45,
            "room": 0.1,
            "drive": 0.05,
            "layers": [
              {
                "kind": "noise",
                "material": "pink",
                "motion": "scrape",
                "label": "Rough wood drag",
                "start": 0,
                "gain": 0.48,
                "attack": 0.05,
                "decay": 0.58,
                "frequency": 670,
                "endFrequency": 580,
                "q": 0.95,
                "texture": 0.78
              },
              {
                "kind": "modal",
                "material": "wood",
                "label": "Counter grain catch",
                "start": 0.53,
                "gain": 0.23,
                "attack": 0.008,
                "decay": 0.09,
                "frequency": 265,
                "endFrequency": 258,
                "q": 2.1,
                "texture": 0.68
              },
              {
                "kind": "modal",
                "material": "ceramic",
                "label": "First porcelain knock",
                "start": 0.7,
                "gain": 0.86,
                "attack": 0.0006,
                "decay": 0.21,
                "frequency": 820,
                "endFrequency": 814,
                "q": 3.6,
                "texture": 0.34
              },
              {
                "kind": "modal",
                "material": "wood",
                "label": "Wooden counter thud",
                "start": 0.701,
                "gain": 0.62,
                "attack": 0.0015,
                "decay": 0.22,
                "frequency": 175,
                "endFrequency": 172,
                "q": 2.8,
                "texture": 0.35
              },
              {
                "kind": "modal",
                "material": "ceramic",
                "label": "Second softer knock",
                "start": 1.02,
                "gain": 0.48,
                "attack": 0.0009,
                "decay": 0.19,
                "frequency": 795,
                "endFrequency": 790,
                "q": 3.4,
                "texture": 0.3
              },
              {
                "kind": "modal",
                "material": "wood",
                "label": "Second counter settle",
                "start": 1.021,
                "gain": 0.34,
                "attack": 0.0018,
                "decay": 0.18,
                "frequency": 170,
                "endFrequency": 168,
                "q": 2.6,
                "texture": 0.32
              }
            ]
          },
          "macros": {
            "hardness": 0.5,
            "space": 0.5,
            "tightness": 0.5
          },
          "seed": 1
        },
        {
          "patch": {
            "name": "Ceramic Mug Slide Knock",
            "duration": 1.45,
            "room": 0.12,
            "drive": 0.05,
            "layers": [
              {
                "kind": "noise",
                "material": "pink",
                "motion": "scrape",
                "label": "Rough wood drag",
                "start": 0,
                "gain": 0.33,
                "attack": 0.05,
                "decay": 0.58,
                "frequency": 760,
                "endFrequency": 620,
                "q": 0.68,
                "texture": 0.78
              },
              {
                "kind": "modal",
                "material": "wood",
                "label": "Counter grain catch",
                "start": 0.53,
                "gain": 0.21,
                "attack": 0.008,
                "decay": 0.09,
                "frequency": 265,
                "endFrequency": 258,
                "q": 2.1,
                "texture": 0.68
              },
              {
                "kind": "modal",
                "material": "ceramic",
                "label": "First porcelain knock",
                "start": 0.7,
                "gain": 0.72,
                "attack": 0.0006,
                "decay": 0.21,
                "frequency": 820,
                "endFrequency": 814,
                "q": 3.6,
                "texture": 0.34
              },
              {
                "kind": "modal",
                "material": "wood",
                "label": "Wooden counter thud",
                "start": 0.701,
                "gain": 0.68,
                "attack": 0.0015,
                "decay": 0.22,
                "frequency": 175,
                "endFrequency": 172,
                "q": 2.8,
                "texture": 0.35
              },
              {
                "kind": "modal",
                "material": "ceramic",
                "label": "Second softer knock",
                "start": 1.02,
                "gain": 0.4,
                "attack": 0.0009,
                "decay": 0.19,
                "frequency": 795,
                "endFrequency": 790,
                "q": 3.4,
                "texture": 0.3
              },
              {
                "kind": "modal",
                "material": "wood",
                "label": "Second counter settle",
                "start": 1.021,
                "gain": 0.38,
                "attack": 0.0018,
                "decay": 0.18,
                "frequency": 170,
                "endFrequency": 168,
                "q": 2.6,
                "texture": 0.32
              }
            ]
          },
          "macros": {
            "hardness": 0.5,
            "space": 0.5,
            "tightness": 0.5
          },
          "seed": 1
        }
      ]
    },
    "neon": {
      "foleyloop": 2,
      "passes": [
        {
          "model": "gemini-4-neon",
          "usage": {
            "promptTokenCount": 2087,
            "candidatesTokenCount": 441,
            "thoughtsTokenCount": 2198,
            "totalTokenCount": 4726
          },
          "elapsedMs": 16866
        },
        {
          "model": "gemini-4-neon",
          "usage": {
            "promptTokenCount": 2847,
            "candidatesTokenCount": 595,
            "thoughtsTokenCount": 2357,
            "totalTokenCount": 5799
          },
          "elapsedMs": 19218
        },
        {
          "model": "gemini-4-neon",
          "usage": {
            "promptTokenCount": 2252,
            "candidatesTokenCount": 596,
            "thoughtsTokenCount": 2046,
            "totalTokenCount": 4894
          },
          "elapsedMs": 17387
        }
      ],
      "mixNote": "The scrape and catch sounded overly bright and forward against the knocks. I lowered and darkened the upper slide layers, added wood body, and eased saturation.",
      "prompt": "A ceramic mug slides over a rough wooden countertop, catches, then makes two distinct porcelain knocks at 0.70 and 1.02 seconds. The second is softer. Close mic, quiet kitchen. Total 1.45 seconds.",
      "model": "gemini-4-neon",
      "note": "The slide fades out before catching, and the second knock lacks wooden weight. I added a rough catch snag and wooden body beneath the second knock.",
      "intent": "Stages a gritty ceramic-on-wood slide building into a catch, followed by a grounded porcelain knock and a softer second knock in a quiet kitchen.",
      "feedback": "",
      "selected": 2,
      "takes": [
        {
          "patch": {
            "name": "Ceramic Mug Slide",
            "duration": 1.45,
            "room": 0.15,
            "drive": 0.08,
            "layers": [
              {
                "kind": "noise",
                "material": "pink",
                "motion": "scrape",
                "label": "Ceramic Foot Scrape",
                "start": 0,
                "gain": 0.44,
                "attack": 0.08,
                "decay": 0.58,
                "frequency": 980,
                "endFrequency": 1320,
                "q": 1.15,
                "texture": 0.88
              },
              {
                "kind": "noise",
                "material": "brown",
                "motion": "scrape",
                "label": "Countertop Grain Drag",
                "start": 0,
                "gain": 0.36,
                "attack": 0.18,
                "decay": 0.5,
                "frequency": 360,
                "endFrequency": 480,
                "q": 0.9,
                "texture": 0.92
              },
              {
                "kind": "modal",
                "material": "ceramic",
                "label": "First Porcelain Knock",
                "start": 0.7,
                "gain": 0.84,
                "attack": 0.001,
                "decay": 0.24,
                "frequency": 1280,
                "endFrequency": 1268,
                "q": 5.2,
                "texture": 0.24
              },
              {
                "kind": "modal",
                "material": "wood",
                "label": "Countertop Knock Body",
                "start": 0.702,
                "gain": 0.54,
                "attack": 0.002,
                "decay": 0.19,
                "frequency": 210,
                "endFrequency": 207,
                "q": 3,
                "texture": 0.3
              },
              {
                "kind": "modal",
                "material": "ceramic",
                "label": "Second Softer Knock",
                "start": 1.02,
                "gain": 0.42,
                "attack": 0.0015,
                "decay": 0.22,
                "frequency": 1360,
                "endFrequency": 1348,
                "q": 4.8,
                "texture": 0.22
              }
            ]
          },
          "macros": {
            "hardness": 0.5,
            "space": 0.5,
            "tightness": 0.5
          },
          "seed": 1
        },
        {
          "patch": {
            "name": "Ceramic Mug Slide",
            "duration": 1.45,
            "room": 0.14,
            "drive": 0.08,
            "layers": [
              {
                "kind": "noise",
                "material": "pink",
                "motion": "scrape",
                "label": "Ceramic Foot Scrape",
                "start": 0,
                "gain": 0.42,
                "attack": 0.24,
                "decay": 0.42,
                "frequency": 920,
                "endFrequency": 1240,
                "q": 1.15,
                "texture": 0.9
              },
              {
                "kind": "noise",
                "material": "brown",
                "motion": "scrape",
                "label": "Countertop Grain Drag",
                "start": 0,
                "gain": 0.38,
                "attack": 0.3,
                "decay": 0.38,
                "frequency": 320,
                "endFrequency": 440,
                "q": 0.95,
                "texture": 0.94
              },
              {
                "kind": "modal",
                "material": "ceramic",
                "label": "First Porcelain Knock",
                "start": 0.7,
                "gain": 0.84,
                "attack": 0.001,
                "decay": 0.19,
                "frequency": 1260,
                "endFrequency": 1248,
                "q": 4.6,
                "texture": 0.26
              },
              {
                "kind": "modal",
                "material": "wood",
                "label": "Countertop Knock Body",
                "start": 0.702,
                "gain": 0.56,
                "attack": 0.002,
                "decay": 0.18,
                "frequency": 205,
                "endFrequency": 202,
                "q": 2.9,
                "texture": 0.32
              },
              {
                "kind": "modal",
                "material": "ceramic",
                "label": "Second Softer Knock",
                "start": 1.02,
                "gain": 0.42,
                "attack": 0.0015,
                "decay": 0.16,
                "frequency": 1350,
                "endFrequency": 1338,
                "q": 4.2,
                "texture": 0.24
              },
              {
                "kind": "noise",
                "material": "pink",
                "motion": "gravel",
                "label": "Countertop Catch Snag",
                "start": 0.56,
                "gain": 0.46,
                "attack": 0.035,
                "decay": 0.095,
                "frequency": 680,
                "endFrequency": 960,
                "q": 1.4,
                "texture": 0.96
              },
              {
                "kind": "modal",
                "material": "wood",
                "label": "Second Knock Wood Body",
                "start": 1.022,
                "gain": 0.28,
                "attack": 0.002,
                "decay": 0.14,
                "frequency": 218,
                "endFrequency": 215,
                "q": 2.8,
                "texture": 0.32
              }
            ]
          },
          "macros": {
            "hardness": 0.5,
            "space": 0.5,
            "tightness": 0.5
          },
          "seed": 1
        },
        {
          "patch": {
            "name": "Ceramic Mug Slide",
            "duration": 1.45,
            "room": 0.16,
            "drive": 0.05,
            "layers": [
              {
                "kind": "noise",
                "material": "pink",
                "motion": "scrape",
                "label": "Ceramic Foot Scrape",
                "start": 0,
                "gain": 0.34,
                "attack": 0.24,
                "decay": 0.42,
                "frequency": 780,
                "endFrequency": 1040,
                "q": 1.35,
                "texture": 0.9
              },
              {
                "kind": "noise",
                "material": "brown",
                "motion": "scrape",
                "label": "Countertop Grain Drag",
                "start": 0,
                "gain": 0.38,
                "attack": 0.3,
                "decay": 0.38,
                "frequency": 320,
                "endFrequency": 440,
                "q": 0.95,
                "texture": 0.94
              },
              {
                "kind": "modal",
                "material": "ceramic",
                "label": "First Porcelain Knock",
                "start": 0.7,
                "gain": 0.76,
                "attack": 0.001,
                "decay": 0.19,
                "frequency": 1260,
                "endFrequency": 1248,
                "q": 4.6,
                "texture": 0.26
              },
              {
                "kind": "modal",
                "material": "wood",
                "label": "Countertop Knock Body",
                "start": 0.702,
                "gain": 0.64,
                "attack": 0.002,
                "decay": 0.18,
                "frequency": 205,
                "endFrequency": 202,
                "q": 2.9,
                "texture": 0.32
              },
              {
                "kind": "modal",
                "material": "ceramic",
                "label": "Second Softer Knock",
                "start": 1.02,
                "gain": 0.38,
                "attack": 0.0015,
                "decay": 0.16,
                "frequency": 1350,
                "endFrequency": 1338,
                "q": 4.2,
                "texture": 0.24
              },
              {
                "kind": "noise",
                "material": "pink",
                "motion": "gravel",
                "label": "Countertop Catch Snag",
                "start": 0.56,
                "gain": 0.36,
                "attack": 0.035,
                "decay": 0.095,
                "frequency": 580,
                "endFrequency": 820,
                "q": 1.5,
                "texture": 0.96
              },
              {
                "kind": "modal",
                "material": "wood",
                "label": "Second Knock Wood Body",
                "start": 1.022,
                "gain": 0.32,
                "attack": 0.002,
                "decay": 0.14,
                "frequency": 218,
                "endFrequency": 215,
                "q": 2.8,
                "texture": 0.32
              }
            ]
          },
          "macros": {
            "hardness": 0.5,
            "space": 0.5,
            "tightness": 0.5
          },
          "seed": 1
        }
      ]
    }
  },
  {
    "id": "gravel",
    "name": "Gravel step",
    "carbon": {
      "foleyloop": 2,
      "passes": [
        {
          "model": "gemini-4-carbon",
          "usage": {
            "promptTokenCount": 2098,
            "candidatesTokenCount": 460,
            "thoughtsTokenCount": 827,
            "totalTokenCount": 3385
          },
          "elapsedMs": 14825
        },
        {
          "model": "gemini-4-carbon",
          "usage": {
            "promptTokenCount": 2852,
            "candidatesTokenCount": 603,
            "thoughtsTokenCount": 219,
            "totalTokenCount": 3674
          },
          "elapsedMs": 10193
        },
        {
          "model": "gemini-4-carbon",
          "usage": {
            "promptTokenCount": 2251,
            "candidatesTokenCount": 1013,
            "thoughtsTokenCount": 1559,
            "totalTokenCount": 4823
          },
          "elapsedMs": 23675
        }
      ],
      "mixNote": "Bright gravel hiss slightly masks the boot's weight and trailing pebbles sit forward. Darkened and trimmed the gravel noise, supported the low thud, and tucked the pebbles.",
      "prompt": "One boot steps onto dry loose gravel outdoors. A weighty heel at the start, the toe crunches down around 0.22 s, then a few small stones scatter irregularly and settle by 0.85 s. One step only, no wet sounds or metallic ring. Total 1 second.",
      "model": "gemini-4-carbon",
      "note": "The heel onset sounds slightly soft and detached from the toe crunch, so a crisp heel stone crush and bridging sole drag add weight and continuous rolling friction.",
      "intent": "A heavy heel thud and coarse grit crunch lead into the toe rolling down around a fifth of a second, scattering dry pebbles that settle before the end.",
      "feedback": "",
      "selected": 2,
      "takes": [
        {
          "patch": {
            "name": "Dry Gravel Boot Step",
            "duration": 1,
            "room": 0.04,
            "drive": 0.08,
            "layers": [
              {
                "kind": "noise",
                "material": "brown",
                "label": "Heel Earth Thud",
                "start": 0,
                "gain": 0.85,
                "attack": 0.002,
                "decay": 0.19,
                "frequency": 125,
                "endFrequency": 85,
                "q": 0.85,
                "texture": 0.45
              },
              {
                "kind": "noise",
                "material": "pink",
                "motion": "gravel",
                "label": "Heel Gravel Impact",
                "start": 0.003,
                "gain": 0.9,
                "attack": 0.012,
                "decay": 0.24,
                "frequency": 1200,
                "endFrequency": 940,
                "q": 0.8,
                "texture": 0.92
              },
              {
                "kind": "noise",
                "material": "pink",
                "motion": "gravel",
                "label": "Toe Crunch Roll",
                "start": 0.195,
                "gain": 0.74,
                "attack": 0.032,
                "decay": 0.28,
                "frequency": 1520,
                "endFrequency": 1080,
                "q": 0.9,
                "texture": 0.95
              },
              {
                "kind": "modal",
                "material": "stone",
                "label": "Compacted Grit Press",
                "start": 0.218,
                "gain": 0.46,
                "attack": 0.005,
                "decay": 0.21,
                "frequency": 260,
                "endFrequency": 255,
                "q": 2.6,
                "texture": 0.48
              },
              {
                "kind": "modal",
                "material": "stone",
                "label": "Scattering Loose Pebbles",
                "start": 0.265,
                "gain": 0.33,
                "attack": 0.015,
                "decay": 0.56,
                "frequency": 1080,
                "endFrequency": 1060,
                "q": 3.1,
                "texture": 0.96
              }
            ]
          },
          "macros": {
            "hardness": 0.5,
            "space": 0.5,
            "tightness": 0.5
          },
          "seed": 1
        },
        {
          "patch": {
            "name": "Dry Gravel Boot Step",
            "duration": 1,
            "room": 0.03,
            "drive": 0.09,
            "layers": [
              {
                "kind": "noise",
                "material": "brown",
                "label": "Heel Earth Thud",
                "start": 0,
                "gain": 0.92,
                "attack": 0.0012,
                "decay": 0.22,
                "frequency": 115,
                "endFrequency": 78,
                "q": 0.75,
                "texture": 0.52
              },
              {
                "kind": "noise",
                "material": "pink",
                "motion": "gravel",
                "label": "Heel Gravel Impact",
                "start": 0.001,
                "gain": 0.88,
                "attack": 0.003,
                "decay": 0.25,
                "frequency": 1080,
                "endFrequency": 860,
                "q": 0.75,
                "texture": 0.94
              },
              {
                "kind": "noise",
                "material": "pink",
                "motion": "gravel",
                "label": "Toe Crunch Roll",
                "start": 0.18,
                "gain": 0.78,
                "attack": 0.04,
                "decay": 0.27,
                "frequency": 1420,
                "endFrequency": 980,
                "q": 0.85,
                "texture": 0.96
              },
              {
                "kind": "modal",
                "material": "stone",
                "label": "Compacted Grit Press",
                "start": 0.215,
                "gain": 0.42,
                "attack": 0.002,
                "decay": 0.17,
                "frequency": 390,
                "endFrequency": 384,
                "q": 2.2,
                "texture": 0.78
              },
              {
                "kind": "modal",
                "material": "stone",
                "label": "Scattering Loose Pebbles",
                "start": 0.25,
                "gain": 0.34,
                "attack": 0.008,
                "decay": 0.58,
                "frequency": 1480,
                "endFrequency": 1460,
                "q": 2.8,
                "texture": 0.98
              },
              {
                "kind": "modal",
                "material": "stone",
                "label": "Heel Stone Crush",
                "start": 0.0015,
                "gain": 0.52,
                "attack": 0.001,
                "decay": 0.18,
                "frequency": 310,
                "endFrequency": 305,
                "q": 2.3,
                "texture": 0.82
              },
              {
                "kind": "noise",
                "material": "pink",
                "motion": "scrape",
                "label": "Sole Grit Shift",
                "start": 0.07,
                "gain": 0.36,
                "attack": 0.09,
                "decay": 0.21,
                "frequency": 760,
                "endFrequency": 620,
                "q": 0.95,
                "texture": 0.88
              }
            ]
          },
          "macros": {
            "hardness": 0.5,
            "space": 0.5,
            "tightness": 0.5
          },
          "seed": 1
        },
        {
          "patch": {
            "name": "Dry Gravel Boot Step",
            "duration": 1,
            "room": 0.03,
            "drive": 0.06,
            "layers": [
              {
                "kind": "noise",
                "material": "brown",
                "label": "Heel Earth Thud",
                "start": 0,
                "gain": 0.98,
                "attack": 0.0012,
                "decay": 0.22,
                "frequency": 130,
                "endFrequency": 82,
                "q": 0.7,
                "texture": 0.52
              },
              {
                "kind": "noise",
                "material": "pink",
                "motion": "gravel",
                "label": "Heel Gravel Impact",
                "start": 0.001,
                "gain": 0.72,
                "attack": 0.003,
                "decay": 0.25,
                "frequency": 960,
                "endFrequency": 780,
                "q": 0.75,
                "texture": 0.94
              },
              {
                "kind": "noise",
                "material": "pink",
                "motion": "gravel",
                "label": "Toe Crunch Roll",
                "start": 0.18,
                "gain": 0.66,
                "attack": 0.04,
                "decay": 0.27,
                "frequency": 1220,
                "endFrequency": 880,
                "q": 0.85,
                "texture": 0.96
              },
              {
                "kind": "modal",
                "material": "stone",
                "label": "Compacted Grit Press",
                "start": 0.215,
                "gain": 0.46,
                "attack": 0.002,
                "decay": 0.17,
                "frequency": 390,
                "endFrequency": 384,
                "q": 2.2,
                "texture": 0.78
              },
              {
                "kind": "modal",
                "material": "stone",
                "label": "Scattering Loose Pebbles",
                "start": 0.25,
                "gain": 0.28,
                "attack": 0.008,
                "decay": 0.58,
                "frequency": 1480,
                "endFrequency": 1460,
                "q": 2.8,
                "texture": 0.98
              },
              {
                "kind": "modal",
                "material": "stone",
                "label": "Heel Stone Crush",
                "start": 0.0015,
                "gain": 0.56,
                "attack": 0.001,
                "decay": 0.18,
                "frequency": 310,
                "endFrequency": 305,
                "q": 2.3,
                "texture": 0.82
              },
              {
                "kind": "noise",
                "material": "pink",
                "motion": "scrape",
                "label": "Sole Grit Shift",
                "start": 0.07,
                "gain": 0.32,
                "attack": 0.09,
                "decay": 0.21,
                "frequency": 760,
                "endFrequency": 620,
                "q": 0.95,
                "texture": 0.88
              }
            ]
          },
          "macros": {
            "hardness": 0.5,
            "space": 0.5,
            "tightness": 0.5
          },
          "seed": 1
        }
      ]
    },
    "neon": {
      "foleyloop": 2,
      "passes": [
        {
          "model": "gemini-4-neon",
          "usage": {
            "promptTokenCount": 2098,
            "candidatesTokenCount": 445,
            "thoughtsTokenCount": 1567,
            "totalTokenCount": 4110
          },
          "elapsedMs": 13323
        },
        {
          "model": "gemini-4-neon",
          "usage": {
            "promptTokenCount": 2846,
            "candidatesTokenCount": 1003,
            "thoughtsTokenCount": 3040,
            "totalTokenCount": 6889
          },
          "elapsedMs": 25252
        },
        {
          "model": "gemini-4-neon",
          "usage": {
            "promptTokenCount": 2241,
            "candidatesTokenCount": 589,
            "thoughtsTokenCount": 2506,
            "totalTokenCount": 5336
          },
          "elapsedMs": 19626
        }
      ],
      "mixNote": "The settling stones ring too prominently in the tail and the toe crunch feels bright. I lowered both scatter layers and darkened the gravel crunches.",
      "prompt": "One boot steps onto dry loose gravel outdoors. A weighty heel at the start, the toe crunches down around 0.22 s, then a few small stones scatter irregularly and settle by 0.85 s. One step only, no wet sounds or metallic ring. Total 1 second.",
      "model": "gemini-4-neon",
      "note": "The heel sounds too light and bright, separating slightly from the toe. I added low sole compression, grounded the gravel crunches, and layered smaller settling pebbles.",
      "intent": "Planned a weighty heel strike at the start, a dry toe crunch around a quarter second, and light scattered stones settling before the end.",
      "feedback": "",
      "selected": 2,
      "takes": [
        {
          "patch": {
            "name": "Dry Gravel Boot Step",
            "duration": 1,
            "room": 0.06,
            "drive": 0.08,
            "layers": [
              {
                "kind": "modal",
                "material": "stone",
                "label": "Heel Ground Thud",
                "start": 0,
                "gain": 0.72,
                "attack": 0.002,
                "decay": 0.14,
                "frequency": 98,
                "endFrequency": 96,
                "q": 2.2,
                "texture": 0.35
              },
              {
                "kind": "noise",
                "material": "pink",
                "motion": "gravel",
                "label": "Heel Gravel Crunch",
                "start": 0.003,
                "gain": 0.76,
                "attack": 0.006,
                "decay": 0.22,
                "frequency": 1250,
                "endFrequency": 1050,
                "q": 0.9,
                "texture": 0.85
              },
              {
                "kind": "noise",
                "material": "brown",
                "motion": "gravel",
                "label": "Toe Weight Shift",
                "start": 0.215,
                "gain": 0.62,
                "attack": 0.015,
                "decay": 0.21,
                "frequency": 580,
                "endFrequency": 550,
                "q": 0.8,
                "texture": 0.78
              },
              {
                "kind": "noise",
                "material": "pink",
                "motion": "gravel",
                "label": "Toe Gravel Crunch",
                "start": 0.22,
                "gain": 0.82,
                "attack": 0.012,
                "decay": 0.32,
                "frequency": 1650,
                "endFrequency": 1320,
                "q": 0.95,
                "texture": 0.92
              },
              {
                "kind": "modal",
                "material": "stone",
                "label": "Loose Stone Scatter",
                "start": 0.38,
                "gain": 0.28,
                "attack": 0.04,
                "decay": 0.44,
                "frequency": 1520,
                "endFrequency": 1500,
                "q": 3,
                "texture": 0.95
              }
            ]
          },
          "macros": {
            "hardness": 0.5,
            "space": 0.5,
            "tightness": 0.5
          },
          "seed": 1
        },
        {
          "patch": {
            "name": "Dry Gravel Boot Step",
            "duration": 1,
            "room": 0.04,
            "drive": 0.06,
            "layers": [
              {
                "kind": "modal",
                "material": "stone",
                "label": "Heel Ground Thud",
                "start": 0,
                "gain": 0.82,
                "attack": 0.002,
                "decay": 0.19,
                "frequency": 105,
                "endFrequency": 103,
                "q": 2,
                "texture": 0.42
              },
              {
                "kind": "noise",
                "material": "pink",
                "motion": "gravel",
                "label": "Heel Gravel Crunch",
                "start": 0.004,
                "gain": 0.72,
                "attack": 0.008,
                "decay": 0.26,
                "frequency": 980,
                "endFrequency": 860,
                "q": 0.85,
                "texture": 0.88
              },
              {
                "kind": "noise",
                "material": "brown",
                "motion": "gravel",
                "label": "Toe Weight Shift",
                "start": 0.21,
                "gain": 0.68,
                "attack": 0.018,
                "decay": 0.24,
                "frequency": 480,
                "endFrequency": 420,
                "q": 0.75,
                "texture": 0.82
              },
              {
                "kind": "noise",
                "material": "pink",
                "motion": "gravel",
                "label": "Toe Gravel Crunch",
                "start": 0.22,
                "gain": 0.78,
                "attack": 0.014,
                "decay": 0.34,
                "frequency": 1380,
                "endFrequency": 1120,
                "q": 0.9,
                "texture": 0.94
              },
              {
                "kind": "modal",
                "material": "stone",
                "label": "Loose Stone Scatter",
                "start": 0.4,
                "gain": 0.26,
                "attack": 0.035,
                "decay": 0.41,
                "frequency": 1180,
                "endFrequency": 1165,
                "q": 2.3,
                "texture": 0.94
              },
              {
                "kind": "noise",
                "material": "brown",
                "label": "Heel Sole Compression",
                "start": 0,
                "gain": 0.64,
                "attack": 0.003,
                "decay": 0.14,
                "frequency": 240,
                "endFrequency": 170,
                "q": 0.7,
                "texture": 0.52
              },
              {
                "kind": "modal",
                "material": "stone",
                "label": "Settling Pebbles",
                "start": 0.52,
                "gain": 0.19,
                "attack": 0.025,
                "decay": 0.3,
                "frequency": 2050,
                "endFrequency": 2020,
                "q": 2.4,
                "texture": 0.96
              }
            ]
          },
          "macros": {
            "hardness": 0.5,
            "space": 0.5,
            "tightness": 0.5
          },
          "seed": 1
        },
        {
          "patch": {
            "name": "Dry Gravel Boot Step",
            "duration": 1,
            "room": 0.04,
            "drive": 0.06,
            "layers": [
              {
                "kind": "modal",
                "material": "stone",
                "label": "Heel Ground Thud",
                "start": 0,
                "gain": 0.82,
                "attack": 0.002,
                "decay": 0.19,
                "frequency": 105,
                "endFrequency": 103,
                "q": 2,
                "texture": 0.42
              },
              {
                "kind": "noise",
                "material": "pink",
                "motion": "gravel",
                "label": "Heel Gravel Crunch",
                "start": 0.004,
                "gain": 0.68,
                "attack": 0.008,
                "decay": 0.26,
                "frequency": 920,
                "endFrequency": 800,
                "q": 0.85,
                "texture": 0.88
              },
              {
                "kind": "noise",
                "material": "brown",
                "motion": "gravel",
                "label": "Toe Weight Shift",
                "start": 0.21,
                "gain": 0.68,
                "attack": 0.018,
                "decay": 0.24,
                "frequency": 480,
                "endFrequency": 420,
                "q": 0.75,
                "texture": 0.82
              },
              {
                "kind": "noise",
                "material": "pink",
                "motion": "gravel",
                "label": "Toe Gravel Crunch",
                "start": 0.22,
                "gain": 0.7,
                "attack": 0.014,
                "decay": 0.34,
                "frequency": 1200,
                "endFrequency": 960,
                "q": 0.8,
                "texture": 0.94
              },
              {
                "kind": "modal",
                "material": "stone",
                "label": "Loose Stone Scatter",
                "start": 0.4,
                "gain": 0.13,
                "attack": 0.035,
                "decay": 0.41,
                "frequency": 1180,
                "endFrequency": 1165,
                "q": 2.3,
                "texture": 0.94
              },
              {
                "kind": "noise",
                "material": "brown",
                "label": "Heel Sole Compression",
                "start": 0,
                "gain": 0.64,
                "attack": 0.003,
                "decay": 0.14,
                "frequency": 240,
                "endFrequency": 170,
                "q": 0.7,
                "texture": 0.52
              },
              {
                "kind": "modal",
                "material": "stone",
                "label": "Settling Pebbles",
                "start": 0.52,
                "gain": 0.1,
                "attack": 0.025,
                "decay": 0.3,
                "frequency": 2050,
                "endFrequency": 2020,
                "q": 2.4,
                "texture": 0.96
              }
            ]
          },
          "macros": {
            "hardness": 0.5,
            "space": 0.5,
            "tightness": 0.5
          },
          "seed": 1
        }
      ]
    }
  },
  {
    "id": "airlock",
    "name": "Airlock",
    "carbon": {
      "foleyloop": 2,
      "passes": [
        {
          "model": "gemini-4-carbon",
          "usage": {
            "promptTokenCount": 2091,
            "candidatesTokenCount": 443,
            "thoughtsTokenCount": 1478,
            "totalTokenCount": 4012
          },
          "elapsedMs": 19866
        },
        {
          "model": "gemini-4-carbon",
          "usage": {
            "promptTokenCount": 2868,
            "candidatesTokenCount": 876,
            "thoughtsTokenCount": 1495,
            "totalTokenCount": 5239
          },
          "elapsedMs": 25105
        },
        {
          "model": "gemini-4-carbon",
          "usage": {
            "promptTokenCount": 2190,
            "candidatesTokenCount": 520,
            "thoughtsTokenCount": 1962,
            "totalTokenCount": 4672
          },
          "elapsedMs": 41839
        }
      ],
      "mixNote": "Bright air hiss, loud track rumble, and a snappy contact masked the steel bolt. Darkening and lowering those noise layers lets the heavy hollow slam dominate.",
      "prompt": "A sci-fi airlock in a steel corridor. A short release of compressed air, a smooth motorized sliding door, then one heavy locking bolt slam at 1.35 seconds with a brief hollow tail. Three clearly separated phases. Total 1.9 seconds.",
      "model": "gemini-4-carbon",
      "note": "The door slide stutters roughly and the final bolt chatters with extra bounces. Smoothing the rail friction and unifying the hollow steel slam fixes both.",
      "intent": "A sharp pneumatic hiss gives way to a smooth motorized rail glide, pausing briefly before a heavy steel bolt slam resonates through the corridor.",
      "feedback": "",
      "selected": 0,
      "takes": [
        {
          "patch": {
            "name": "Corridor Airlock Seal",
            "duration": 1.9,
            "room": 0.34,
            "drive": 0.14,
            "layers": [
              {
                "kind": "noise",
                "material": "white",
                "motion": "air",
                "label": "Compressed Air Vent",
                "start": 0,
                "gain": 0.48,
                "attack": 0.012,
                "decay": 0.31,
                "frequency": 2900,
                "endFrequency": 1850,
                "q": 0.85,
                "texture": 0.52
              },
              {
                "kind": "fm",
                "material": "sine",
                "motion": "motor",
                "label": "Door Servo Drive",
                "start": 0.42,
                "gain": 0.23,
                "attack": 0.08,
                "decay": 0.76,
                "frequency": 150,
                "endFrequency": 168,
                "q": 1.7,
                "texture": 0.42
              },
              {
                "kind": "noise",
                "material": "brown",
                "motion": "scrape",
                "label": "Smooth Track Glide",
                "start": 0.43,
                "gain": 0.44,
                "attack": 0.09,
                "decay": 0.75,
                "frequency": 410,
                "endFrequency": 470,
                "q": 1.15,
                "texture": 0.74
              },
              {
                "kind": "noise",
                "material": "pink",
                "label": "Bolt Strike Contact",
                "start": 1.35,
                "gain": 0.56,
                "attack": 0.0008,
                "decay": 0.09,
                "frequency": 1400,
                "endFrequency": 950,
                "q": 0.9,
                "texture": 0.46
              },
              {
                "kind": "modal",
                "material": "metal",
                "label": "Heavy Locking Bolt",
                "start": 1.352,
                "gain": 0.92,
                "attack": 0.0018,
                "decay": 0.52,
                "frequency": 116,
                "endFrequency": 114,
                "q": 4.8,
                "texture": 0.42
              }
            ]
          },
          "macros": {
            "hardness": 0.5,
            "space": 0.5,
            "tightness": 0.5
          },
          "seed": 1
        },
        {
          "patch": {
            "name": "Corridor Airlock Seal",
            "duration": 1.9,
            "room": 0.38,
            "drive": 0.15,
            "layers": [
              {
                "kind": "noise",
                "material": "white",
                "motion": "air",
                "label": "Compressed Air Vent",
                "start": 0,
                "gain": 0.48,
                "attack": 0.01,
                "decay": 0.28,
                "frequency": 3100,
                "endFrequency": 1900,
                "q": 0.85,
                "texture": 0.42
              },
              {
                "kind": "fm",
                "material": "sine",
                "motion": "motor",
                "label": "Door Servo Drive",
                "start": 0.4,
                "gain": 0.2,
                "attack": 0.09,
                "decay": 0.72,
                "frequency": 136,
                "endFrequency": 148,
                "q": 1.4,
                "texture": 0.18
              },
              {
                "kind": "noise",
                "material": "brown",
                "motion": "motor",
                "label": "Smooth Track Glide",
                "start": 0.41,
                "gain": 0.48,
                "attack": 0.09,
                "decay": 0.72,
                "frequency": 290,
                "endFrequency": 340,
                "q": 1.05,
                "texture": 0.26
              },
              {
                "kind": "noise",
                "material": "pink",
                "label": "Bolt Strike Contact",
                "start": 1.35,
                "gain": 0.58,
                "attack": 0.0006,
                "decay": 0.055,
                "frequency": 1650,
                "endFrequency": 1100,
                "q": 0.85,
                "texture": 0.24
              },
              {
                "kind": "modal",
                "material": "metal",
                "label": "Heavy Locking Bolt",
                "start": 1.351,
                "gain": 0.94,
                "attack": 0.0012,
                "decay": 0.42,
                "frequency": 108,
                "endFrequency": 107,
                "q": 4.4,
                "texture": 0.15
              },
              {
                "kind": "modal",
                "material": "metal",
                "label": "Hollow Corridor Tail",
                "start": 1.354,
                "gain": 0.38,
                "attack": 0.003,
                "decay": 0.51,
                "frequency": 284,
                "endFrequency": 282,
                "q": 6.4,
                "texture": 0.18
              }
            ]
          },
          "macros": {
            "hardness": 0.5,
            "space": 0.5,
            "tightness": 0.5
          },
          "seed": 1
        },
        {
          "patch": {
            "name": "Corridor Airlock Seal",
            "duration": 1.9,
            "room": 0.35,
            "drive": 0.17,
            "layers": [
              {
                "kind": "noise",
                "material": "white",
                "motion": "air",
                "label": "Compressed Air Vent",
                "start": 0,
                "gain": 0.36,
                "attack": 0.01,
                "decay": 0.28,
                "frequency": 2600,
                "endFrequency": 1450,
                "q": 0.95,
                "texture": 0.42
              },
              {
                "kind": "fm",
                "material": "sine",
                "motion": "motor",
                "label": "Door Servo Drive",
                "start": 0.4,
                "gain": 0.22,
                "attack": 0.09,
                "decay": 0.72,
                "frequency": 136,
                "endFrequency": 148,
                "q": 1.4,
                "texture": 0.18
              },
              {
                "kind": "noise",
                "material": "brown",
                "motion": "motor",
                "label": "Smooth Track Glide",
                "start": 0.41,
                "gain": 0.32,
                "attack": 0.09,
                "decay": 0.72,
                "frequency": 240,
                "endFrequency": 280,
                "q": 0.9,
                "texture": 0.26
              },
              {
                "kind": "noise",
                "material": "pink",
                "label": "Bolt Strike Contact",
                "start": 1.35,
                "gain": 0.45,
                "attack": 0.0006,
                "decay": 0.055,
                "frequency": 1150,
                "endFrequency": 680,
                "q": 0.9,
                "texture": 0.24
              },
              {
                "kind": "modal",
                "material": "metal",
                "label": "Heavy Locking Bolt",
                "start": 1.351,
                "gain": 0.98,
                "attack": 0.0012,
                "decay": 0.42,
                "frequency": 108,
                "endFrequency": 107,
                "q": 4.4,
                "texture": 0.15
              },
              {
                "kind": "modal",
                "material": "metal",
                "label": "Hollow Corridor Tail",
                "start": 1.354,
                "gain": 0.42,
                "attack": 0.003,
                "decay": 0.51,
                "frequency": 284,
                "endFrequency": 282,
                "q": 6.4,
                "texture": 0.18
              }
            ]
          },
          "macros": {
            "hardness": 0.5,
            "space": 0.5,
            "tightness": 0.5
          },
          "seed": 1
        }
      ]
    },
    "neon": {
      "foleyloop": 2,
      "passes": [
        {
          "model": "gemini-4-neon",
          "usage": {
            "promptTokenCount": 2091,
            "candidatesTokenCount": 446,
            "thoughtsTokenCount": 1687,
            "totalTokenCount": 4224
          },
          "elapsedMs": 13916
        },
        {
          "model": "gemini-4-neon",
          "usage": {
            "promptTokenCount": 2871,
            "candidatesTokenCount": 588,
            "thoughtsTokenCount": 3080,
            "totalTokenCount": 6539
          },
          "elapsedMs": 23874
        },
        {
          "model": "gemini-4-neon",
          "usage": {
            "promptTokenCount": 2262,
            "candidatesTokenCount": 589,
            "thoughtsTokenCount": 2361,
            "totalTokenCount": 5212
          },
          "elapsedMs": 18332
        }
      ],
      "mixNote": "The sliding door sits soft and dark between the air burst and heavy slam. Lowered the air hiss, lifted the door layers, and brightened the rail glide.",
      "prompt": "A sci-fi airlock in a steel corridor. A short release of compressed air, a smooth motorized sliding door, then one heavy locking bolt slam at 1.35 seconds with a brief hollow tail. Three clearly separated phases. Total 1.9 seconds.",
      "model": "gemini-4-neon",
      "note": "The sliding door phase sounds faint and muffled between the sharp air burst and heavy slam. Adding rail glide friction and hollow corridor resonance clarifies the sequence.",
      "intent": "Starts with a crisp air vent hiss, pauses into a smooth motorized door slide, then lands a heavy steel bolt slam with a brief hollow corridor tail.",
      "feedback": "",
      "selected": 2,
      "takes": [
        {
          "patch": {
            "name": "Sci-Fi Airlock Seal",
            "duration": 1.9,
            "room": 0.36,
            "drive": 0.18,
            "layers": [
              {
                "kind": "noise",
                "material": "white",
                "motion": "air",
                "label": "Compressed Air Release",
                "start": 0,
                "gain": 0.55,
                "attack": 0.008,
                "decay": 0.28,
                "frequency": 3200,
                "endFrequency": 1600,
                "q": 0.85,
                "texture": 0.35
              },
              {
                "kind": "noise",
                "material": "brown",
                "motion": "motor",
                "label": "Sliding Door Track",
                "start": 0.42,
                "gain": 0.48,
                "attack": 0.14,
                "decay": 0.68,
                "frequency": 210,
                "endFrequency": 165,
                "q": 1.1,
                "texture": 0.45
              },
              {
                "kind": "fm",
                "material": "sine",
                "motion": "motor",
                "label": "Door Servo Drive",
                "start": 0.44,
                "gain": 0.2,
                "attack": 0.12,
                "decay": 0.64,
                "frequency": 145,
                "endFrequency": 118,
                "q": 1.4,
                "texture": 0.35
              },
              {
                "kind": "noise",
                "material": "pink",
                "label": "Bolt Strike Contact",
                "start": 1.35,
                "gain": 0.52,
                "attack": 0.0006,
                "decay": 0.075,
                "frequency": 1800,
                "endFrequency": 900,
                "q": 0.8,
                "texture": 0.4
              },
              {
                "kind": "modal",
                "material": "metal",
                "label": "Heavy Locking Bolt",
                "start": 1.352,
                "gain": 0.88,
                "attack": 0.0015,
                "decay": 0.48,
                "frequency": 118,
                "endFrequency": 116,
                "q": 4.8,
                "texture": 0.38
              }
            ]
          },
          "macros": {
            "hardness": 0.5,
            "space": 0.5,
            "tightness": 0.5
          },
          "seed": 1
        },
        {
          "patch": {
            "name": "Sci-Fi Airlock Seal",
            "duration": 1.9,
            "room": 0.42,
            "drive": 0.2,
            "layers": [
              {
                "kind": "noise",
                "material": "white",
                "motion": "air",
                "label": "Compressed Air Release",
                "start": 0,
                "gain": 0.52,
                "attack": 0.006,
                "decay": 0.26,
                "frequency": 2800,
                "endFrequency": 1250,
                "q": 0.9,
                "texture": 0.42
              },
              {
                "kind": "noise",
                "material": "brown",
                "motion": "motor",
                "label": "Sliding Door Track",
                "start": 0.42,
                "gain": 0.58,
                "attack": 0.14,
                "decay": 0.65,
                "frequency": 250,
                "endFrequency": 185,
                "q": 1,
                "texture": 0.52
              },
              {
                "kind": "fm",
                "material": "sine",
                "motion": "motor",
                "label": "Door Servo Drive",
                "start": 0.44,
                "gain": 0.22,
                "attack": 0.13,
                "decay": 0.62,
                "frequency": 165,
                "endFrequency": 132,
                "q": 1.2,
                "texture": 0.28
              },
              {
                "kind": "noise",
                "material": "pink",
                "label": "Bolt Strike Contact",
                "start": 1.35,
                "gain": 0.56,
                "attack": 0.0005,
                "decay": 0.068,
                "frequency": 1950,
                "endFrequency": 850,
                "q": 0.85,
                "texture": 0.45
              },
              {
                "kind": "modal",
                "material": "metal",
                "label": "Heavy Locking Bolt",
                "start": 1.352,
                "gain": 0.9,
                "attack": 0.0012,
                "decay": 0.46,
                "frequency": 116,
                "endFrequency": 114,
                "q": 4.8,
                "texture": 0.4
              },
              {
                "kind": "noise",
                "material": "pink",
                "motion": "scrape",
                "label": "Steel Rail Glide",
                "start": 0.43,
                "gain": 0.34,
                "attack": 0.15,
                "decay": 0.62,
                "frequency": 680,
                "endFrequency": 520,
                "q": 1.25,
                "texture": 0.58
              },
              {
                "kind": "modal",
                "material": "metal",
                "label": "Hollow Corridor Body",
                "start": 1.355,
                "gain": 0.3,
                "attack": 0.004,
                "decay": 0.48,
                "frequency": 295,
                "endFrequency": 291,
                "q": 6.8,
                "texture": 0.26
              }
            ]
          },
          "macros": {
            "hardness": 0.5,
            "space": 0.5,
            "tightness": 0.5
          },
          "seed": 1
        },
        {
          "patch": {
            "name": "Sci-Fi Airlock Seal",
            "duration": 1.9,
            "room": 0.42,
            "drive": 0.2,
            "layers": [
              {
                "kind": "noise",
                "material": "white",
                "motion": "air",
                "label": "Compressed Air Release",
                "start": 0,
                "gain": 0.44,
                "attack": 0.006,
                "decay": 0.26,
                "frequency": 2800,
                "endFrequency": 1250,
                "q": 0.9,
                "texture": 0.42
              },
              {
                "kind": "noise",
                "material": "brown",
                "motion": "motor",
                "label": "Sliding Door Track",
                "start": 0.42,
                "gain": 0.62,
                "attack": 0.14,
                "decay": 0.65,
                "frequency": 250,
                "endFrequency": 185,
                "q": 1,
                "texture": 0.52
              },
              {
                "kind": "fm",
                "material": "sine",
                "motion": "motor",
                "label": "Door Servo Drive",
                "start": 0.44,
                "gain": 0.28,
                "attack": 0.13,
                "decay": 0.62,
                "frequency": 165,
                "endFrequency": 132,
                "q": 1.2,
                "texture": 0.28
              },
              {
                "kind": "noise",
                "material": "pink",
                "label": "Bolt Strike Contact",
                "start": 1.35,
                "gain": 0.56,
                "attack": 0.0005,
                "decay": 0.068,
                "frequency": 1950,
                "endFrequency": 850,
                "q": 0.85,
                "texture": 0.45
              },
              {
                "kind": "modal",
                "material": "metal",
                "label": "Heavy Locking Bolt",
                "start": 1.352,
                "gain": 0.9,
                "attack": 0.0012,
                "decay": 0.46,
                "frequency": 116,
                "endFrequency": 114,
                "q": 4.8,
                "texture": 0.4
              },
              {
                "kind": "noise",
                "material": "pink",
                "motion": "scrape",
                "label": "Steel Rail Glide",
                "start": 0.43,
                "gain": 0.4,
                "attack": 0.15,
                "decay": 0.62,
                "frequency": 820,
                "endFrequency": 640,
                "q": 1.5,
                "texture": 0.58
              },
              {
                "kind": "modal",
                "material": "metal",
                "label": "Hollow Corridor Body",
                "start": 1.355,
                "gain": 0.3,
                "attack": 0.004,
                "decay": 0.48,
                "frequency": 295,
                "endFrequency": 291,
                "q": 6.8,
                "texture": 0.26
              }
            ]
          },
          "macros": {
            "hardness": 0.5,
            "space": 0.5,
            "tightness": 0.5
          },
          "seed": 1
        }
      ]
    }
  }
];
