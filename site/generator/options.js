// every option of the generator, as data. the page and the local server both read this.
export default {
 "DEFAULT": {
  "bg": "#b38ede",
  "skin": "#c08a63",
  "blush": "#c0685a",
  "blushAmt": 0.35,
  "lip": "#7a2f3e",
  "face": {},
  "eyes": {
   "iris": "#4a2f1c",
   "lash": "bold",
   "wing": 0.7,
   "lowerLine": true,
   "gazeX": 0,
   "gazeY": 0
  },
  "brow": {
   "style": "bold",
   "color": "#15110f",
   "raiseL": 0,
   "raiseR": 0
  },
  "hair": {
   "style": "bob",
   "color": "#17151a",
   "tip": "#b9b6bd",
   "tipStart": 0.62
  },
  "mouth": {
   "style": "smile",
   "teeth": "white"
  },
  "beard": {
   "style": "none",
   "color": "#15110f"
  },
  "wear": {
   "glasses": {
    "style": "none"
   },
   "hat": {
    "style": "none"
   },
   "earrings": {
    "style": "none"
   },
   "nose": {
    "style": "none"
   },
   "mouth": {
    "item": "none"
   }
  },
  "marks": {
   "moles": [],
   "freckles": 0,
   "scar": "none"
  },
  "makeup": {
   "shadow": {
    "style": "none",
    "color": "#1c1518",
    "amt": 0.9
   },
   "blackEye": 0
  },
  "pose": {
   "yaw": 0,
   "pitch": 0,
   "roll": 0
  }
 },
 "CATS": [
  {
   "id": "skin",
   "controls": [
    {
     "type": "swatch",
     "path": "skin",
     "colors": [
      "#f7dac8",
      "#f0c7a8",
      "#e3b08c",
      "#d39c74",
      "#c08a63",
      "#a9744f",
      "#8f5c3c",
      "#74472d",
      "#5a3522",
      "#402519"
     ]
    },
    {
     "type": "options",
     "label": "freckles",
     "path": "marks.freckles",
     "values": [
      0,
      0.5,
      1
     ],
     "names": [
      "none",
      "some",
      "lots"
     ]
    },
    {
     "type": "options",
     "label": "beauty mark",
     "path": "marks.moles",
     "values": [
      [],
      [
       {
        "at": "lip",
        "side": 1
       }
      ],
      [
       {
        "at": "eye",
        "side": -1
       }
      ],
      [
       {
        "at": "cheek",
        "side": 1
       }
      ],
      [
       {
        "at": "chin",
        "side": -1
       },
       {
        "at": "cheek",
        "side": -1
       }
      ],
      [
       {
        "at": "brow",
        "side": 1
       }
      ]
     ],
     "names": [
      "none",
      "lip",
      "eye",
      "cheek",
      "two",
      "forehead"
     ]
    },
    {
     "type": "options",
     "label": "scar",
     "path": "marks.scar",
     "values": [
      "none",
      "forehead",
      "brow",
      "cheek",
      "lip"
     ]
    },
    {
     "type": "options",
     "label": "black eye",
     "path": "makeup.blackEye",
     "values": [
      0,
      -1,
      1
     ],
     "names": [
      "none",
      "left",
      "right"
     ]
    }
   ]
  },
  {
   "id": "head",
   "controls": [
    {
     "type": "preset",
     "label": "shape",
     "values": [
      {
       "name": "oval",
       "set": {
        "face.jaw": 0,
        "face.chin": 0,
        "face.chinLen": 0,
        "face.cheek": 0
       }
      },
      {
       "name": "round",
       "set": {
        "face.jaw": 0.7,
        "face.chin": 0.5,
        "face.chinLen": -0.7,
        "face.cheek": 0.8
       }
      },
      {
       "name": "heart",
       "set": {
        "face.jaw": -0.9,
        "face.chin": -0.6,
        "face.chinLen": 0.1,
        "face.cheek": 0.2
       }
      },
      {
       "name": "square",
       "set": {
        "face.jaw": 1,
        "face.chin": 1,
        "face.chinLen": 0,
        "face.cheek": -0.2
       }
      },
      {
       "name": "long",
       "set": {
        "face.jaw": -0.2,
        "face.chin": 0.2,
        "face.chinLen": 1,
        "face.cheek": -0.4
       }
      },
      {
       "name": "soft",
       "set": {
        "face.jaw": 0.4,
        "face.chin": -0.2,
        "face.chinLen": -0.3,
        "face.cheek": 1
       }
      }
     ]
    }
   ]
  },
  {
   "id": "hair",
   "controls": [
    {
     "type": "options",
     "path": "hair.style",
     "values": [
      "none",
      "buzz",
      "slick",
      "thin",
      "short",
      "quiff",
      "mohawk",
      "bob",
      "long",
      "fringe",
      "pony",
      "bun",
      "buns",
      "curls",
      "waves",
      "locs",
      "twists",
      "boxBraids",
      "braidsBack",
      "haloBraid",
      "spiky",
      "afro"
     ]
    },
    {
     "type": "swatch",
     "label": "colour",
     "path": "hair.color",
     "colors": [
      "#17151a",
      "#2e1d14",
      "#4a2f1c",
      "#6b3a1e",
      "#8a3b1c",
      "#b5562a",
      "#b08a55",
      "#e0b96a",
      "#ece4d2",
      "#8f8f93",
      "#e8e8ea",
      "#f08ac0",
      "#c0222b",
      "#2f6fe0",
      "#3fbf6a",
      "#7a4fd0"
     ]
    },
    {
     "type": "swatch",
     "label": "tips",
     "path": "hair.tip",
     "colors": [
      "#17151a",
      "#2e1d14",
      "#4a2f1c",
      "#6b3a1e",
      "#8a3b1c",
      "#b5562a",
      "#b08a55",
      "#e0b96a",
      "#ece4d2",
      "#8f8f93",
      "#e8e8ea",
      "#f08ac0",
      "#c0222b",
      "#2f6fe0",
      "#3fbf6a",
      "#7a4fd0"
     ],
     "none": true
    },
    {
     "type": "swatch",
     "label": "streak",
     "path": "hair.streak",
     "colors": [
      "#17151a",
      "#2e1d14",
      "#4a2f1c",
      "#6b3a1e",
      "#8a3b1c",
      "#b5562a",
      "#b08a55",
      "#e0b96a",
      "#ece4d2",
      "#8f8f93",
      "#e8e8ea",
      "#f08ac0",
      "#c0222b",
      "#2f6fe0",
      "#3fbf6a",
      "#7a4fd0"
     ],
     "none": true
    },
    {
     "type": "options",
     "label": "streak style",
     "path": "hair.stripes",
     "values": [
      false,
      true
     ],
     "names": [
      "band",
      "stripes"
     ]
    }
   ]
  },
  {
   "id": "brows",
   "controls": [
    {
     "type": "options",
     "path": "brow.style",
     "values": [
      "soft",
      "bold",
      "arched",
      "straight",
      "angry",
      "thin",
      "sad"
     ]
    },
    {
     "type": "swatch",
     "label": "colour",
     "path": "brow.color",
     "colors": [
      "#17151a",
      "#2e1d14",
      "#4a2f1c",
      "#6b3a1e",
      "#8a3b1c",
      "#b5562a",
      "#b08a55",
      "#e0b96a",
      "#ece4d2",
      "#8f8f93",
      "#e8e8ea",
      "#f08ac0",
      "#c0222b",
      "#2f6fe0",
      "#3fbf6a",
      "#7a4fd0"
     ]
    },
    {
     "type": "preset",
     "label": "raise",
     "values": [
      {
       "name": "none",
       "set": {
        "brow.raiseL": 0,
        "brow.raiseR": 0
       }
      },
      {
       "name": "left",
       "set": {
        "brow.raiseL": 0.07,
        "brow.raiseR": 0
       }
      },
      {
       "name": "right",
       "set": {
        "brow.raiseL": 0,
        "brow.raiseR": 0.07
       }
      },
      {
       "name": "both",
       "set": {
        "brow.raiseL": 0.06,
        "brow.raiseR": 0.06
       }
      }
     ]
    }
   ]
  },
  {
   "id": "eyes",
   "controls": [
    {
     "type": "preset",
     "label": "shape",
     "values": [
      {
       "name": "big",
       "set": {
        "face.eyeSize": 0,
        "face.eyeOpen": 0,
        "face.eyeTilt": 0,
        "face.eyeRound": 0
       }
      },
      {
       "name": "round",
       "set": {
        "face.eyeSize": 0.1,
        "face.eyeOpen": 0.2,
        "face.eyeTilt": -0.4,
        "face.eyeRound": 1
       }
      },
      {
       "name": "cat",
       "set": {
        "face.eyeSize": 0,
        "face.eyeOpen": -0.3,
        "face.eyeTilt": 1,
        "face.eyeRound": -0.5
       }
      },
      {
       "name": "sleepy",
       "set": {
        "face.eyeSize": -0.2,
        "face.eyeOpen": -1.6,
        "face.eyeTilt": -0.2,
        "face.eyeRound": 0
       }
      },
      {
       "name": "narrow",
       "set": {
        "face.eyeSize": -0.7,
        "face.eyeOpen": -0.9,
        "face.eyeTilt": 0.2,
        "face.eyeRound": -0.3
       }
      },
      {
       "name": "wide",
       "set": {
        "face.eyeSize": 0.4,
        "face.eyeOpen": 0.45,
        "face.eyeTilt": 0,
        "face.eyeRound": 0.3
       }
      }
     ]
    },
    {
     "type": "swatch",
     "label": "colour",
     "path": "eyes.iris",
     "colors": [
      "#2a1a10",
      "#4a2f1c",
      "#7a4a1e",
      "#8a6a2a",
      "#4f7a3f",
      "#3f8f86",
      "#4a7fb5",
      "#6f8aa0",
      "#7c7f86",
      "#6a4fb0"
     ]
    },
    {
     "type": "preset",
     "label": "liner",
     "values": [
      {
       "name": "soft",
       "set": {
        "eyes.lash": "thin",
        "eyes.wing": 0,
        "eyes.lowerLine": false
       }
      },
      {
       "name": "bold",
       "set": {
        "eyes.lash": "bold",
        "eyes.wing": 0,
        "eyes.lowerLine": false
       }
      },
      {
       "name": "wing",
       "set": {
        "eyes.lash": "bold",
        "eyes.wing": 0.7,
        "eyes.lowerLine": true
       }
      },
      {
       "name": "big wing",
       "set": {
        "eyes.lash": "bold",
        "eyes.wing": 1.3,
        "eyes.lowerLine": true
       }
      }
     ]
    },
    {
     "type": "preset",
     "label": "look",
     "values": [
      {
       "name": "ahead",
       "set": {
        "eyes.gazeX": 0,
        "eyes.gazeY": 0
       }
      },
      {
       "name": "left",
       "set": {
        "eyes.gazeX": -0.16,
        "eyes.gazeY": 0
       }
      },
      {
       "name": "right",
       "set": {
        "eyes.gazeX": 0.16,
        "eyes.gazeY": 0
       }
      },
      {
       "name": "up",
       "set": {
        "eyes.gazeX": 0,
        "eyes.gazeY": 0.08
       }
      },
      {
       "name": "side eye",
       "set": {
        "eyes.gazeX": 0.2,
        "eyes.gazeY": 0.05
       }
      }
     ]
    },
    {
     "type": "options",
     "label": "shadow",
     "path": "makeup.shadow.style",
     "values": [
      "none",
      "lid",
      "smoky",
      "wing"
     ]
    },
    {
     "type": "swatch",
     "label": "shadow colour",
     "path": "makeup.shadow.color",
     "colors": [
      "#1c1518",
      "#3a2a2e",
      "#5b3a2a",
      "#7a3fa0",
      "#2f5fb0",
      "#2f8f6a",
      "#c0447a",
      "#c9a24a"
     ]
    }
   ]
  },
  {
   "id": "nose",
   "controls": [
    {
     "type": "preset",
     "label": "shape",
     "values": [
      {
       "name": "button",
       "set": {
        "face.noseW": 0,
        "face.noseL": 0,
        "face.noseTip": 0
       }
      },
      {
       "name": "small",
       "set": {
        "face.noseW": -0.7,
        "face.noseL": -0.6,
        "face.noseTip": -0.6
       }
      },
      {
       "name": "wide",
       "set": {
        "face.noseW": 1,
        "face.noseL": 0,
        "face.noseTip": 0.5
       }
      },
      {
       "name": "long",
       "set": {
        "face.noseW": -0.2,
        "face.noseL": 1,
        "face.noseTip": 0
       }
      },
      {
       "name": "big",
       "set": {
        "face.noseW": 0.7,
        "face.noseL": 0.7,
        "face.noseTip": 1
       }
      }
     ]
    },
    {
     "type": "options",
     "label": "piercing",
     "path": "wear.nose.style",
     "values": [
      "none",
      "ring",
      "septum",
      "stud"
     ],
     "defaults": "nose"
    },
    {
     "type": "options",
     "label": "metal",
     "path": "wear.nose.metal",
     "values": [
      "gold",
      "silver"
     ]
    }
   ]
  },
  {
   "id": "mouth",
   "controls": [
    {
     "type": "options",
     "path": "mouth.style",
     "values": [
      "smile",
      "neutral",
      "frown",
      "smirk",
      "grin",
      "laugh",
      "sneer",
      "open",
      "tongue"
     ]
    },
    {
     "type": "swatch",
     "label": "lips",
     "path": "lip",
     "colors": [
      "#7a2f3e",
      "#a3243b",
      "#cf3257",
      "#e06a86",
      "#c9705f",
      "#a85a48",
      "#8e3a59",
      "#5a1e2b",
      "#2a1418",
      "#6a3fa0"
     ],
     "auto": "natural"
    },
    {
     "type": "options",
     "label": "teeth",
     "path": "mouth.teeth",
     "values": [
      "white",
      "gold",
      "goldBottom"
     ],
     "names": [
      "white",
      "gold",
      "gold bottom"
     ]
    },
    {
     "type": "options",
     "label": "in the mouth",
     "path": "wear.mouth.item",
     "values": [
      "none",
      "cig",
      "cigar",
      "toothpick",
      "pill"
     ]
    }
   ]
  },
  {
   "id": "beard",
   "label": "facial hair",
   "controls": [
    {
     "type": "options",
     "path": "beard.style",
     "values": [
      "none",
      "stubble",
      "mustache",
      "handlebar",
      "soul",
      "goatee",
      "chin",
      "short",
      "full",
      "long",
      "strap"
     ]
    },
    {
     "type": "swatch",
     "label": "colour",
     "path": "beard.color",
     "colors": [
      "#17151a",
      "#2e1d14",
      "#4a2f1c",
      "#6b3a1e",
      "#8a3b1c",
      "#b5562a",
      "#b08a55",
      "#e0b96a",
      "#ece4d2",
      "#8f8f93",
      "#e8e8ea",
      "#f08ac0",
      "#c0222b",
      "#2f6fe0",
      "#3fbf6a",
      "#7a4fd0"
     ]
    }
   ]
  },
  {
   "id": "glasses",
   "controls": [
    {
     "type": "options",
     "path": "wear.glasses.style",
     "values": [
      "none",
      "rect",
      "cat",
      "aviator",
      "shield",
      "oversize",
      "round"
     ],
     "defaults": "glasses"
    },
    {
     "type": "options",
     "label": "worn",
     "path": "wear.glasses.pos",
     "values": [
      "eyes",
      "low",
      "forehead"
     ]
    },
    {
     "type": "swatch",
     "label": "frame",
     "path": "wear.glasses.frame",
     "colors": [
      "#111111",
      "#f2f2f2",
      "#c0222b",
      "#f5c518",
      "#2f6fe0",
      "#39ff14",
      "#7a1f3a",
      "#ff7a1a",
      "#7a4fd0",
      "#8a5a2a",
      "#f08ac0",
      "#1f7a5a"
     ]
    },
    {
     "type": "options",
     "label": "lens",
     "path": "wear.glasses.lens",
     "values": [
      "clear",
      "tint",
      "mirror"
     ]
    },
    {
     "type": "swatch",
     "label": "lens colour",
     "path": "wear.glasses.lensColor",
     "colors": [
      "#111111",
      "#f2f2f2",
      "#c0222b",
      "#f5c518",
      "#2f6fe0",
      "#39ff14",
      "#7a1f3a",
      "#ff7a1a",
      "#7a4fd0",
      "#8a5a2a",
      "#f08ac0",
      "#1f7a5a"
     ]
    }
   ]
  },
  {
   "id": "hat",
   "label": "headwear",
   "controls": [
    {
     "type": "options",
     "path": "wear.hat.style",
     "values": [
      "none",
      "beanie",
      "cap",
      "capBack",
      "visor",
      "bucket"
     ],
     "defaults": "hat"
    },
    {
     "type": "swatch",
     "label": "colour",
     "path": "wear.hat.color",
     "colors": [
      "#111111",
      "#f2f2f2",
      "#c0222b",
      "#f5c518",
      "#2f6fe0",
      "#39ff14",
      "#7a1f3a",
      "#ff7a1a",
      "#7a4fd0",
      "#8a5a2a",
      "#f08ac0",
      "#1f7a5a"
     ]
    },
    {
     "type": "swatch",
     "label": "accent",
     "path": "wear.hat.accent",
     "colors": [
      "#111111",
      "#f2f2f2",
      "#c0222b",
      "#f5c518",
      "#2f6fe0",
      "#39ff14",
      "#7a1f3a",
      "#ff7a1a",
      "#7a4fd0",
      "#8a5a2a",
      "#f08ac0",
      "#1f7a5a"
     ]
    }
   ]
  },
  {
   "id": "ears",
   "label": "earrings",
   "controls": [
    {
     "type": "options",
     "path": "wear.earrings.style",
     "values": [
      "none",
      "hoopS",
      "hoopL",
      "stud",
      "cuff",
      "drop"
     ],
     "defaults": "earrings"
    },
    {
     "type": "options",
     "label": "metal",
     "path": "wear.earrings.metal",
     "values": [
      "gold",
      "silver"
     ]
    },
    {
     "type": "options",
     "label": "side",
     "path": "wear.earrings.side",
     "values": [
      "both",
      "left",
      "right"
     ]
    }
   ]
  },
  {
   "id": "pose",
   "controls": [
    {
     "type": "swatch",
     "label": "background",
     "path": "bg",
     "colors": [
      "#b38ede",
      "#a584eb",
      "#b299c3",
      "#bdb2f1",
      "#fc9bfc",
      "#f36da7",
      "#fca1c2",
      "#fdd069",
      "#8af9b9",
      "#d9ebd4",
      "#94d7e0",
      "#bde8f1",
      "#a8b6d7",
      "#acbce0",
      "#bbb5ae",
      "#111111"
     ]
    },
    {
     "type": "preset",
     "label": "head",
     "values": [
      {
       "name": "front",
       "set": {
        "pose.yaw": 0
       }
      },
      {
       "name": "turned left",
       "set": {
        "pose.yaw": -20
       }
      },
      {
       "name": "turned right",
       "set": {
        "pose.yaw": 20
       }
      }
     ]
    },
    {
     "type": "preset",
     "label": "tilt",
     "values": [
      {
       "name": "straight",
       "set": {
        "pose.roll": 0
       }
      },
      {
       "name": "tilted",
       "set": {
        "pose.roll": 10
       }
      }
     ]
    }
   ],
   "label": "pose & background"
  }
 ],
 "SKIN": [
  "#f7dac8",
  "#f0c7a8",
  "#e3b08c",
  "#d39c74",
  "#c08a63",
  "#a9744f",
  "#8f5c3c",
  "#74472d",
  "#5a3522",
  "#402519"
 ],
 "HAIRC": [
  "#17151a",
  "#2e1d14",
  "#4a2f1c",
  "#6b3a1e",
  "#8a3b1c",
  "#b5562a",
  "#b08a55",
  "#e0b96a",
  "#ece4d2",
  "#8f8f93",
  "#e8e8ea",
  "#f08ac0",
  "#c0222b",
  "#2f6fe0",
  "#3fbf6a",
  "#7a4fd0"
 ],
 "IRIS": [
  "#2a1a10",
  "#4a2f1c",
  "#7a4a1e",
  "#8a6a2a",
  "#4f7a3f",
  "#3f8f86",
  "#4a7fb5",
  "#6f8aa0",
  "#7c7f86",
  "#6a4fb0"
 ],
 "LIPS": [
  "#7a2f3e",
  "#a3243b",
  "#cf3257",
  "#e06a86",
  "#c9705f",
  "#a85a48",
  "#8e3a59",
  "#5a1e2b",
  "#2a1418",
  "#6a3fa0"
 ],
 "BG": [
  "#b38ede",
  "#a584eb",
  "#b299c3",
  "#bdb2f1",
  "#fc9bfc",
  "#f36da7",
  "#fca1c2",
  "#fdd069",
  "#8af9b9",
  "#d9ebd4",
  "#94d7e0",
  "#bde8f1",
  "#a8b6d7",
  "#acbce0",
  "#bbb5ae",
  "#111111"
 ],
 "STUFF": [
  "#111111",
  "#f2f2f2",
  "#c0222b",
  "#f5c518",
  "#2f6fe0",
  "#39ff14",
  "#7a1f3a",
  "#ff7a1a",
  "#7a4fd0",
  "#8a5a2a",
  "#f08ac0",
  "#1f7a5a"
 ],
 "WD": {
  "glasses": {
   "rect": {
    "frame": "#141416",
    "lens": "clear",
    "lensColor": "#cfe2ff",
    "pos": "eyes"
   },
   "cat": {
    "frame": "#141416",
    "lens": "clear",
    "lensColor": "#cfe2ff",
    "pos": "eyes"
   },
   "aviator": {
    "frame": "silver",
    "lens": "mirror",
    "lensColor": "#2a78f0",
    "pos": "eyes"
   },
   "shield": {
    "frame": "#3dff2e",
    "lens": "mirror",
    "lensColor": "#272e2a",
    "pos": "eyes"
   },
   "oversize": {
    "frame": "#4a2a17",
    "lens": "tint",
    "lensColor": "#7a4a22",
    "pos": "eyes"
   },
   "round": {
    "frame": "gold",
    "lens": "clear",
    "lensColor": "#e6efff",
    "pos": "eyes"
   }
  },
  "hat": {
   "beanie": {
    "color": "#f3c22b",
    "accent": "#8a4a26"
   },
   "cap": {
    "color": "#7c2337",
    "accent": "#f4c81e"
   },
   "capBack": {
    "color": "#1b1b1f",
    "accent": "#1b1b1f"
   },
   "visor": {
    "color": "#d8cdb8",
    "accent": "#c8342c"
   },
   "bucket": {
    "color": "#e9e2d0",
    "accent": "#e9e2d0"
   }
  },
  "earrings": {
   "hoopS": {
    "metal": "gold",
    "side": "both"
   },
   "hoopL": {
    "metal": "silver",
    "side": "both"
   },
   "stud": {
    "metal": "silver",
    "side": "both"
   },
   "cuff": {
    "metal": "silver",
    "side": "right"
   },
   "drop": {
    "metal": "silver",
    "side": "right"
   }
  },
  "nose": {
   "ring": {
    "metal": "silver",
    "side": "left"
   },
   "septum": {
    "metal": "silver"
   },
   "stud": {
    "metal": "gold",
    "side": "left"
   }
  },
  "mouth": {
   "cig": {
    "side": "right"
   },
   "cigar": {
    "side": "left"
   },
   "toothpick": {
    "side": "right"
   },
   "pill": {
    "color": "#7a35c9",
    "color2": "#f4f1ee"
   }
  }
 }
};
