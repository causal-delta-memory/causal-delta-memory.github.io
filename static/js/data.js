/* ============================================================================
   Causal Delta Memory (CDM) - experimental evaluation data.
   Transcribed from the manuscript (Tabs. 1-4, Figs. 1, 3) and supplementary
   material (suite-level RoboMME results, closed-loop SigLIP reconstruction MSE).
   ============================================================================ */
window.CDM_DATA = {
  /* Complete-task success over 20 physical trials per task (Unitree G1D). */
  realRobot: {
    methods: [
      { key: "pi05",   name: "π<sub>0.5</sub>",   color: "#e4e1dc", stroke: "#c8c4bd" },
      { key: "memvla", name: "MemoryVLA",  color: "#b5b1aa", stroke: "#9d988f" },
      { key: "cdm",    name: "CDM (Ours)", color: "#e08a4a", stroke: "#c7743a" }
    ],
    tasks: [
      { id: "pick_rgb", name: "Pick RGB", probe: "State-aliased · Progress",
        instruction: "Lift and return the red, green, and blue cubes sequentially to their initial positions.",
        need: "Returning each cube restores the pre-grasp scene; only interaction history distinguishes completed cubes from pending ones.",
        pi05: 40, memvla: 25, cdm: 70 },
      { id: "restore_rgb", name: "Restore RGB", probe: "State-aliased · Spatial recall",
        instruction: "Pack all three cubes into the tray, then return each cube to its initial tabletop position.",
        need: "Packing all cubes into the tray erases their initial tabletop coordinates from the current observation.",
        pi05: 40, memvla: 25, cdm: 65 },
      { id: "stack_cups", name: "Stack Cups", probe: "Multi-stage sequence",
        instruction: "Nest the paper cup inside the mug, then stack the tin on top.",
        need: "Tracks stage progression across cup nesting and top-tin placement under transient wrist occlusions.",
        pi05: 70, memvla: 60, cdm: 85 },
      { id: "transfer_object", name: "Transfer Object", probe: "Multi-stage sequence",
        instruction: "Remove the cube from the tray, then place the mug inside the cleared tray.",
        need: "Maintains ordered stage execution across tray clearing and subsequent mug insertion.",
        pi05: 60, memvla: 45, cdm: 70 },
      { id: "pick_in_order", name: "Pick in Order", probe: "Ordered sequence",
        instruction: "Remove the tin, cube, and glue stick from the tray in the instructed order.",
        need: "Tracks completed object removals across bimanual handovers to enforce the instructed sequence.",
        pi05: 45, memvla: 35, cdm: 60 }
    ],
    avg: { pi05: 51.0, memvla: 38.0, cdm: 70.0 }
  },

  /* LIBERO-Mem system-level comparison (20 held-out initial states per task). */
  liberoMemTable: [
    { m: "VPP backbone",        v: [30, 10, 10, 0, 0, 0, 0, 0, 0, 0], avg: 5.0 },
    { m: "Cosmos-RF backbone",  v: [0, 5, 0, 0, 0, 0, 0, 0, 15, 10], avg: 3.0 },
    { m: "MemoryVLA",           v: [55, 0, 35, 0, 5, 0, 0, 0, 0, 0], avg: 9.5 },
    { m: "2AM<sup>†</sup>",     v: [1.7, 5.0, 5.0, 6.7, 6.7, 2.5, 7.5, 10.0, 47.5, 25.8], avg: 11.8 },
    { m: "Gated Memory Policy", v: [85, 45, 20, 5, 40, 0, 0, 0, 0, 0], avg: 19.5 },
    { m: "MemoryVAM (DiT)",     v: [75, 65, 65, 15, 55, 35, 10, 10, 25, 50], avg: 40.5 },
    { m: "MemoryVAM (UNet)",    v: [85, 65, 90, 10, 35, 0, 25, 5, 40, 70], avg: 42.5 },
    { m: "CDM (Ours)<sup>‡</sup>", v: [100, 80, 95, 80, 95, 95, 95, 40, 100, 100], avg: 88.0, ours: true }
  ],

  /* LIBERO-Mem task specifications. */
  liberoMem: [
    { id: "T1",  code: "lm01", group: "State",    name: "Bowl 1×",   task: "Pick up the bowl and place it back on the plate once.",
      remember: "Binary completion under state aliasing: returning the bowl restores the exact initial scene." },
    { id: "T2",  code: "lm02", group: "State",    name: "Bottle 1×", task: "Lift the bottle and place it back on the plate once.",
      remember: "Pre- vs. post-action disambiguation once the bottle returns to its initial pose." },
    { id: "T3",  code: "lm03", group: "Count",    name: "Bowl 3×",   task: "Lift the bowl and place it back on the plate three times.",
      remember: "Completed repetition count across three visually identical pick-and-place cycles." },
    { id: "T4",  code: "lm04", group: "Count",    name: "Bottle 3×", task: "Lift the bottle and place it back on the plate three times.",
      remember: "Cycle count across three repetitions without overshooting after the third placement." },
    { id: "T5",  code: "lm05", group: "Count",    name: "Bowl 5×",   task: "Lift the bowl and place it back on the plate five times.",
      remember: "Sustained repetition tracking across five aliased cycles (~380 control steps)." },
    { id: "T6",  code: "lm06", group: "Count",    name: "Bowl 7×",   task: "Lift the bowl and place it back on the plate seven times.",
      remember: "Long-horizon repetition counting across seven cycles (up to 655 control steps)." },
    { id: "T7",  code: "lm07", group: "Order",    name: "Swap Two Bowls", task: "Swap the positions of two identical bowls via an empty plate.",
      remember: "Intermediate swap stage across visually symmetric multi-plate configurations." },
    { id: "T8",  code: "lm08", group: "Order",    name: "Rotate Three Bowls", task: "Cyclically shift three identical bowls one plate to the right via an empty plate.",
      remember: "Full multi-bowl permutation history over the longest horizon (up to 677 steps)." },
    { id: "T9",  code: "lm09", group: "Identity", name: "Center Target Basket", task: "Place the cream cheese into the nearest basket, then move that basket to the center.",
      remember: "Container identity after the placed object becomes visually occluded." },
    { id: "T10", code: "lm10", group: "Identity", name: "Center Empty Basket", task: "Place the cream cheese into the nearest basket, then move the empty basket to the center.",
      remember: "Unoccupied container identity across two visually identical baskets." }
  ],

  /* Suite-level RoboMME success (%). */
  robommeSuites: {
    suites: ["Counting", "Permanence", "Reference", "Imitation", "Overall"],
    series: [
      { name: "π<sub>0.5</sub>",            color: "#e4e1dc", stroke: "#c8c4bd", v: [28.8, 17.0, 17.2, 8.8, 17.9] },
      { name: "FrameSamp+Modul",   color: "#cfcac2", stroke: "#b5b1aa", v: [65.2, 25.1, 36.3, 51.4, 44.5] },
      { name: "T²Mem",             color: "#a9a49b", stroke: "#8f8a82", v: [78.2, 49.2, 38.7, 61.4, 56.8] },
      { name: "PonderPounce (9B MLLM)", color: "#77736d", stroke: "#5f5b55", v: [74.7, 62.8, 72.2, 33.7, 60.8] },
      { name: "CDM (Ours)",        color: "#e08a4a", stroke: "#c7743a", v: [73.0, 59.0, 58.0, 76.0, 66.5] },
      { name: "Oracle subgoals (privileged)", color: "rgba(138,163,207,0.18)", stroke: "#6f8cc0", dashed: true, v: [83.9, 93.3, 95.2, 64.0, 84.1] }
    ]
  },

  /* Representative RoboMME tasks; privileged oracle corresponds to GroundSG + oracle subgoals. */
  robomme: [
    { id: "route_stick",     name: "RouteStick",       suite: "Imitation",  desc: "Retrace the continuous multi-waypoint trajectory demonstrated around tabletop pegs.", cdm: 90.0, oracle: 55.6 },
    { id: "insert_peg",      name: "InsertPeg",        suite: "Imitation",  desc: "Insert the peg from the approach direction shown in the pre-execution video.",         cdm: 44.0, oracle: 15.6 },
    { id: "pattern_lock",    name: "PatternLock",      suite: "Imitation",  desc: "Reproduce the sequential grid trajectory shown in the demonstration video.",          cdm: 86.0, oracle: 97.0 },
    { id: "video_place_ord", name: "VideoPlaceOrder",  suite: "Reference",  desc: "Place objects in the demonstrated sequence over horizons up to 1,411 steps.",         cdm: 82.0, oracle: 100.0 },
    { id: "video_place_btn", name: "VideoPlaceButton", suite: "Reference",  desc: "Place the target object at the location referenced in the video.",                    cdm: 80.0, oracle: 100.0 },
    { id: "video_unmask",    name: "VideoUnmask",      suite: "Permanence", desc: "Retrieve the target object after containers become occluded in the video.",           cdm: 88.0, oracle: 98.8 },
    { id: "button_unmask",   name: "ButtonUnmask",     suite: "Permanence", desc: "Press a button to briefly reveal occluded objects, then retrieve the target.",        cdm: 86.0, oracle: 95.0 },
    { id: "swing_xtimes",    name: "SwingXtimes",      suite: "Counting",   desc: "Execute the instructed number of bilateral swing cycles before terminating.",         cdm: 92.0, oracle: 100.0 },
    { id: "stop_cube",       name: "StopCube",         suite: "Counting",   desc: "Count passes of a moving cube and halt it on the instructed pass.",                   cdm: 64.0, oracle: 49.7 }
  ],

  /* LIBERO-Long comparison. */
  liberoLong: [
    { m: "OpenVLA", v: 53.0 }, { m: "π<sub>0</sub>-FAST", v: 61.2 }, { m: "MGP-Long", v: 82.0 },
    { m: "π<sub>0.5</sub>", v: 92.4 }, { m: "MemoryVLA", v: 93.4 }, { m: "π<sub>0.5</sub> + Latent Bridge<sup>†</sup>", v: 93.5 },
    { m: "Video Policy<sup>†</sup>", v: 93.8 }, { m: "HiF-VLA", v: 94.4 }, { m: "OpenVLA-OFT", v: 94.5 },
    { m: "FibVLA", v: 95.2 }, { m: "CDM (Ours)", v: 96.4, ours: true }
  ],

  /* Controlled ablation under an equal 512-token history budget. */
  ladder: [
    { key: "pool",   name: "Spatial frame pooling",      ctx: "Per-frame 2×2 average pool",   ref: "Independent",            mseIn: 0.62, mseOut: 0.62, all: 74.0, order: 27.5, ms: 0.01 },
    { key: "pair",   name: "Pairwise delta tokens",      ctx: "Adjacent frame pair",              ref: "Predecessor x<sub>k−1</sub>", mseIn: 0.29, mseOut: 1.89, all: 79.0, order: 42.5, ms: 1.67 },
    { key: "single", name: "Single-anchor delta stream", ctx: "Full causal attention",            ref: "Initial anchor x<sub>0</sub>",     mseIn: 0.17, mseOut: 0.48, all: 80.0, order: 42.5, ms: 8.61 },
    { key: "cdm",    name: "CDM (Ours)",                 ctx: "Anchor sink + 8-frame window",     ref: "Periodic x<sub>a</sub> (R = 32)",  mseIn: 0.17, mseOut: 0.20, all: 81.0, order: 62.5, ms: 1.31, ours: true }
  ],

  /* Closed-loop SigLIP reconstruction MSE on the longest T8 episode (68 history frames, S = 10),
     only frame 0 observed (supplementary, Fig. S-recon). */
  reconMSE: {
    pool: [0.631,0.629,0.66,0.663,0.65,0.62,0.588,0.59,0.597,0.6,0.679,0.624,0.628,0.625,0.621,0.643,0.648,0.607,0.606,0.623,0.593,0.586,0.612,0.598,0.595,0.681,0.646,0.647,0.626,0.618,0.622,0.625,0.622,0.596,0.585,0.595,0.599,0.572,0.554,0.577,0.57,0.571,0.641,0.667,0.686,0.663,0.652,0.621,0.607,0.64,0.635,0.612,0.599,0.587,0.622,0.623,0.646,0.668,0.673,0.705,0.684,0.649,0.643,0.644,0.616,0.619,0.607,0.602],
    pair: [0,0.099,0.127,0.142,0.155,0.162,0.156,0.16,0.166,0.181,0.211,0.189,0.188,0.193,0.211,0.236,0.254,0.257,0.275,0.297,0.313,0.341,0.33,0.352,0.357,0.41,0.421,0.434,0.448,0.476,0.537,0.631,0.689,0.715,0.745,0.772,0.82,0.862,0.892,0.928,0.974,1.026,1.117,1.159,1.198,1.237,1.26,1.321,1.404,1.513,1.592,1.627,1.678,1.751,1.874,1.988,2.15,2.333,2.487,2.644,2.78,2.973,3.18,3.377,3.597,3.834,4.1,4.213],
    single: [0,0.112,0.136,0.145,0.153,0.158,0.146,0.148,0.153,0.164,0.189,0.164,0.157,0.154,0.167,0.18,0.177,0.155,0.144,0.161,0.152,0.178,0.173,0.182,0.19,0.233,0.217,0.199,0.171,0.154,0.16,0.173,0.183,0.176,0.173,0.157,0.188,0.206,0.21,0.228,0.257,0.295,0.345,0.369,0.386,0.394,0.407,0.43,0.443,0.442,0.462,0.467,0.469,0.478,0.509,0.513,0.538,0.604,0.656,0.697,0.711,0.727,0.746,0.763,0.799,0.839,0.853,0.88],
    windowed: [0,0.111,0.137,0.146,0.155,0.16,0.148,0.15,0.155,0.166,0.192,0.166,0.159,0.156,0.168,0.181,0.178,0.156,0.145,0.163,0.153,0.179,0.174,0.182,0.191,0.234,0.218,0.2,0.173,0.157,0.164,0.176,0.185,0.173,0.168,0.152,0.181,0.194,0.195,0.212,0.24,0.276,0.323,0.318,0.328,0.335,0.344,0.373,0.383,0.378,0.386,0.378,0.385,0.386,0.404,0.412,0.422,0.443,0.471,0.503,0.512,0.519,0.535,0.558,0.59,0.626,0.647,0.666],
    cdm: [0,0.111,0.137,0.146,0.155,0.16,0.148,0.15,0.155,0.166,0.192,0.166,0.159,0.156,0.168,0.181,0.178,0.156,0.145,0.163,0.153,0.179,0.174,0.182,0.191,0.234,0.218,0.2,0.173,0.157,0.164,0.177,0.182,0.176,0.177,0.165,0.191,0.196,0.189,0.19,0.194,0.205,0.233,0.211,0.209,0.205,0.192,0.203,0.204,0.213,0.228,0.218,0.203,0.182,0.187,0.183,0.198,0.212,0.218,0.224,0.207,0.193,0.199,0.2,0.196,0.219,0.226,0.231],
    oracle: [0,0.111,0.137,0.146,0.155,0.16,0.148,0.15,0.155,0.166,0.192,0.166,0.159,0.156,0.168,0.181,0.178,0.156,0.145,0.163,0.153,0.179,0.174,0.182,0.191,0.234,0.218,0.2,0.173,0.157,0.164,0.177,0.121,0.147,0.161,0.161,0.194,0.206,0.2,0.199,0.201,0.208,0.237,0.217,0.218,0.216,0.201,0.211,0.214,0.232,0.251,0.24,0.222,0.197,0.2,0.198,0.217,0.232,0.236,0.241,0.222,0.206,0.212,0.212,0.081,0.128,0.156,0.161]
  },

  /* Test-time history truncation of the fully fine-tuned LIBERO-Mem policy (Sec. 4.3, Fig. 1). */
  horizon: {
    labels: ["0", "4", "8", "16", "32", "full"],
    t7: [0, 0, 35, 50, 85, 95],
    t8: [0, 0, 0, 10, 25, 40]
  },

  /* Attention of the VLM readout query over CDM history (supplementary, attention probe):
     one held-out T5 demonstration; values are x uniform over frames at least 3 steps old. */
  attnProbe: {"task":"T5 bowl 5x","steps":[0,10,20,30,40,50,60,70,80,90,100,110,120,130,140,150,160,170,180,190,200,210,220,230,240,250,260,270,280,290,300,310,320,330,340,350,360],"matrix":[[null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],[null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],[null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],[null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],[0.7,1.3,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],[0.53,1.33,1.14,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],[0.31,1.12,1.57,1.0,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],[0.28,0.87,1.5,1.27,1.08,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],[0.44,1.09,0.75,1.4,1.33,0.99,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],[0.56,1.15,1.1,0.98,1.54,1.21,0.45,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],[0.76,1.68,1.11,1.01,1.11,1.09,0.41,0.84,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],[0.81,1.44,1.06,0.93,0.89,0.72,0.42,0.73,1.99,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],[0.91,1.35,0.95,1.08,0.7,0.61,0.36,0.76,1.64,1.63,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],[1.12,1.34,1.01,0.72,0.78,0.48,0.35,0.59,1.7,1.52,1.39,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],[0.77,1.35,1.22,0.59,0.62,0.45,0.22,0.36,1.12,1.48,1.14,2.69,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],[0.96,0.88,0.98,0.81,0.65,0.29,0.15,0.26,0.98,0.87,0.82,2.87,2.45,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],[1.0,1.2,0.91,1.14,0.68,0.31,0.16,0.23,0.55,0.72,0.67,2.63,2.54,1.26,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],[1.49,1.68,0.99,0.8,0.75,0.25,0.22,0.31,0.86,0.51,0.52,1.39,2.66,1.13,1.43,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],[1.21,2.25,1.13,0.74,0.59,0.19,0.12,0.24,0.79,0.38,0.3,1.17,1.96,1.15,1.45,2.35,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],[1.17,1.35,2.04,0.96,0.62,0.23,0.12,0.17,0.89,0.37,0.24,0.7,1.37,1.32,1.2,1.92,2.33,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],[1.3,1.46,1.23,1.41,0.77,0.33,0.14,0.21,0.77,0.56,0.28,0.62,1.06,0.85,0.94,1.81,2.31,1.94,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],[1.12,1.34,1.31,0.91,0.95,0.35,0.15,0.13,0.46,0.88,0.24,0.47,0.56,0.87,0.54,1.07,1.61,1.92,4.12,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],[1.25,1.36,1.31,1.04,0.98,0.55,0.13,0.18,0.26,0.63,0.22,0.46,0.62,0.46,0.53,1.13,1.13,1.11,4.38,2.27,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],[1.31,1.22,1.14,0.96,1.39,0.75,0.24,0.28,0.45,0.35,0.36,0.39,1.04,0.47,0.3,1.16,1.4,0.99,2.76,2.24,1.8,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],[1.2,1.52,1.31,1.1,1.96,0.61,0.24,0.31,0.6,0.33,0.26,0.46,0.48,0.28,0.31,0.55,0.86,0.56,2.52,2.28,1.58,2.67,null,null,null,null,null,null,null,null,null,null,null,null,null,null,null],[1.66,1.59,1.95,1.33,1.54,0.51,0.23,0.26,0.62,0.51,0.29,0.38,0.69,0.23,0.4,1.65,0.66,0.44,1.46,1.19,1.21,2.04,2.15,null,null,null,null,null,null,null,null,null,null,null,null,null,null],[1.98,2.0,1.27,1.6,1.38,0.56,0.3,0.23,0.33,0.52,0.29,0.33,0.62,0.27,0.26,1.63,0.56,0.33,0.72,1.09,0.56,1.5,1.79,3.88,null,null,null,null,null,null,null,null,null,null,null,null,null],[2.35,2.86,1.11,0.75,0.77,0.6,0.24,0.24,0.3,0.31,0.32,0.41,0.37,0.16,0.27,0.96,0.84,0.33,0.43,0.63,0.47,0.69,0.83,2.21,6.55,null,null,null,null,null,null,null,null,null,null,null,null],[2.5,3.23,1.64,0.92,0.66,0.96,0.21,0.2,0.31,0.32,0.29,0.41,0.5,0.19,0.18,0.58,0.51,0.42,0.44,0.49,0.5,0.67,0.5,0.77,5.98,2.62,null,null,null,null,null,null,null,null,null,null,null],[2.0,2.93,2.46,1.33,0.84,0.54,0.17,0.15,0.27,0.34,0.3,0.5,0.66,0.32,0.33,0.44,0.55,0.31,0.61,0.35,0.44,0.74,0.54,0.7,4.79,2.07,2.32,null,null,null,null,null,null,null,null,null,null],[1.44,2.81,2.38,1.58,1.75,0.98,0.18,0.16,0.24,0.29,0.34,0.43,0.89,0.37,0.37,0.52,0.55,0.34,0.36,0.31,0.25,0.3,0.45,0.44,3.6,1.38,1.87,3.42,null,null,null,null,null,null,null,null,null],[1.77,2.1,2.6,1.88,1.39,1.96,0.29,0.15,0.24,0.34,0.27,0.43,0.71,0.39,0.35,0.52,0.56,0.34,0.52,0.34,0.25,0.79,0.3,0.42,2.27,1.07,1.1,2.91,2.74,null,null,null,null,null,null,null,null],[1.9,2.31,1.84,1.91,1.58,2.19,0.29,0.24,0.2,0.35,0.3,0.31,0.39,0.24,0.26,0.49,0.6,0.37,0.49,0.28,0.19,1.18,0.27,0.28,1.65,0.95,0.64,1.65,2.41,4.25,null,null,null,null,null,null,null],[2.02,2.43,1.62,1.45,1.4,1.35,0.4,0.3,0.27,0.21,0.24,0.41,0.31,0.27,0.25,0.39,0.6,0.4,0.45,0.5,0.21,1.11,0.37,0.27,0.86,0.65,0.54,0.88,1.88,3.35,5.63,null,null,null,null,null,null],[1.75,2.69,2.27,1.4,1.16,1.79,0.42,0.26,0.28,0.23,0.17,0.39,0.73,0.24,0.25,0.46,0.54,0.44,0.63,0.34,0.21,0.39,0.41,0.29,0.89,0.42,0.74,1.29,1.02,2.65,5.19,2.05,null,null,null,null,null],[1.08,3.13,1.82,2.34,0.96,0.79,0.48,0.46,0.36,0.27,0.25,0.28,0.43,0.26,0.24,0.37,0.48,0.5,0.65,0.48,0.31,0.51,0.45,0.35,0.97,0.31,0.65,2.2,1.06,2.53,3.26,1.57,3.2,null,null,null,null],[2.58,2.57,2.76,1.12,1.04,0.91,0.37,0.45,0.63,0.37,0.34,0.46,0.46,0.18,0.18,0.29,0.52,0.33,0.67,0.45,0.29,0.39,0.35,0.29,0.66,0.3,0.4,0.74,0.76,0.97,3.04,1.33,2.19,5.58,null,null,null]],"putDown":[12,18,24,30,36],"enrich":{"pool":{"release":1.12,"grasp":0.84,"carry":1.0,"other":1.04},"cdm":{"release":1.71,"grasp":0.78,"carry":0.89,"other":1.09}},"drop":{"pool":{"em_top":5.5,"em_rand":5.7,"em_bot":4.8},"cdm":{"em_top":6.4,"em_rand":2.8,"em_bot":1.6}}}
};
