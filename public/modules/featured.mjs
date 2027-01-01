// Captured live vault session. Take A came from Flash-Lite before the two Helium passes.
export const vaultSession={
  "foleyloop": 2,
  "passes": [
    {
      "model": "Selected take"
    },
    {
      "model": "gemini-helium"
    },
    {
      "model": "gemini-helium"
    }
  ],
  "mixNote": "The slam transient sounds slightly bright and hissy over the heavy body. Lowered and darkened it, eased drive slightly, and added a touch of room.",
  "prompt": "A steel vault bolts shut. A sharp click, a short pause, then the bolt scrapes forward and SLAMS home with a rattling metallic tail. Heavy and close.",
  "model": "gemini-3.1-flash-lite / gemini-helium",
  "note": "The opening click rings too sharply and the scrape sounds muffled. I tamed the click, shifted the scrape higher, and added a crisp impact edge with a longer rattle.",
  "intent": "The sequence moves from a precise mechanical trigger to a friction-heavy slide, concluding with a resonant, weighty metallic impact and subtle hardware vibration.",
  "feedback": "",
  "selected": 2,
  "takes": [
    {
      "patch": {
        "name": "Heavy Vault Bolt Closure",
        "duration": 0.85,
        "room": 0.15,
        "drive": 0.45,
        "layers": [
          {
            "kind": "modal",
            "material": "metal",
            "label": "initial latch click",
            "start": 0,
            "gain": 0.85,
            "attack": 0.001,
            "decay": 0.08,
            "frequency": 2200,
            "endFrequency": 2150,
            "q": 8.5,
            "texture": 0.35
          },
          {
            "kind": "noise",
            "material": "brown",
            "label": "bolt scrape friction",
            "start": 0.15,
            "gain": 0.45,
            "attack": 0.08,
            "decay": 0.35,
            "frequency": 350,
            "endFrequency": 420,
            "q": 1.2,
            "texture": 0.85
          },
          {
            "kind": "modal",
            "material": "metal",
            "label": "heavy bolt slam",
            "start": 0.48,
            "gain": 0.95,
            "attack": 0.002,
            "decay": 0.32,
            "frequency": 120,
            "endFrequency": 118,
            "q": 4.5,
            "texture": 0.45
          },
          {
            "kind": "modal",
            "material": "metal",
            "label": "rattling tail",
            "start": 0.52,
            "gain": 0.42,
            "attack": 0.01,
            "decay": 0.31999999999999995,
            "frequency": 650,
            "endFrequency": 640,
            "q": 3.2,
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
        "name": "Heavy Vault Bolt Closure",
        "duration": 0.98,
        "room": 0.16,
        "drive": 0.42,
        "layers": [
          {
            "kind": "modal",
            "material": "metal",
            "label": "initial latch click",
            "start": 0,
            "gain": 0.34,
            "attack": 0.001,
            "decay": 0.055,
            "frequency": 1950,
            "endFrequency": 1920,
            "q": 5,
            "texture": 0.45
          },
          {
            "kind": "noise",
            "material": "pink",
            "label": "bolt scrape friction",
            "start": 0.18,
            "gain": 0.42,
            "attack": 0.06,
            "decay": 0.25,
            "frequency": 780,
            "endFrequency": 960,
            "q": 1.4,
            "texture": 0.9
          },
          {
            "kind": "modal",
            "material": "metal",
            "label": "heavy bolt slam",
            "start": 0.48,
            "gain": 0.95,
            "attack": 0.0015,
            "decay": 0.36,
            "frequency": 115,
            "endFrequency": 112,
            "q": 4.2,
            "texture": 0.4
          },
          {
            "kind": "modal",
            "material": "metal",
            "label": "rattling tail",
            "start": 0.51,
            "gain": 0.38,
            "attack": 0.008,
            "decay": 0.42,
            "frequency": 620,
            "endFrequency": 608,
            "q": 3.6,
            "texture": 0.96
          },
          {
            "kind": "noise",
            "material": "white",
            "label": "slam contact transient",
            "start": 0.478,
            "gain": 0.5,
            "attack": 0.0005,
            "decay": 0.025,
            "frequency": 1800,
            "endFrequency": 1200,
            "q": 0.9,
            "texture": 0.6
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
        "name": "Heavy Vault Bolt Closure",
        "duration": 0.98,
        "room": 0.19,
        "drive": 0.36,
        "layers": [
          {
            "kind": "modal",
            "material": "metal",
            "label": "initial latch click",
            "start": 0,
            "gain": 0.34,
            "attack": 0.001,
            "decay": 0.055,
            "frequency": 1950,
            "endFrequency": 1920,
            "q": 5,
            "texture": 0.45
          },
          {
            "kind": "noise",
            "material": "pink",
            "label": "bolt scrape friction",
            "start": 0.18,
            "gain": 0.42,
            "attack": 0.06,
            "decay": 0.25,
            "frequency": 780,
            "endFrequency": 960,
            "q": 1.4,
            "texture": 0.9
          },
          {
            "kind": "modal",
            "material": "metal",
            "label": "heavy bolt slam",
            "start": 0.48,
            "gain": 0.95,
            "attack": 0.0015,
            "decay": 0.36,
            "frequency": 115,
            "endFrequency": 112,
            "q": 4.2,
            "texture": 0.4
          },
          {
            "kind": "modal",
            "material": "metal",
            "label": "rattling tail",
            "start": 0.51,
            "gain": 0.38,
            "attack": 0.008,
            "decay": 0.42,
            "frequency": 620,
            "endFrequency": 608,
            "q": 3.6,
            "texture": 0.96
          },
          {
            "kind": "noise",
            "material": "white",
            "label": "slam contact transient",
            "start": 0.478,
            "gain": 0.36,
            "attack": 0.0005,
            "decay": 0.025,
            "frequency": 1500,
            "endFrequency": 1000,
            "q": 0.9,
            "texture": 0.6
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
;
