const ROOMS = [
  {
    "id": "zimmer1",
    "num": "01",
    "name": "Zimmer 1",
    "area": "17,01 m²",
    "resident": "Nadine",
    "emoji": "👩‍🦰",
    "tags": [
      "Volleyball",
      "Pferde",
      "Island"
    ],
    "points": [
      {
        "x": 395,
        "y": 419
      },
      {
        "x": 324,
        "y": 421
      },
      {
        "x": 324,
        "y": 414
      },
      {
        "x": 269,
        "y": 416
      },
      {
        "x": 270,
        "y": 357
      },
      {
        "x": 295,
        "y": 356
      },
      {
        "x": 293,
        "y": 293
      },
      {
        "x": 389,
        "y": 295
      }
    ]
  },
  {
    "id": "zimmer2",
    "num": "02",
    "name": "Zimmer 2",
    "area": "13,28 m²",
    "resident": "Alex",
    "emoji": "🧑‍💻",
    "tags": [
      "Programmieren",
      "Jacken",
      "Salsa"
    ],
    "points": [
      {
        "x": 402,
        "y": 419
      },
      {
        "x": 395,
        "y": 269
      },
      {
        "x": 478,
        "y": 268
      },
      {
        "x": 486,
        "y": 419
      }
    ],
    "labelOffset": {
      "x": 5,
      "y": 0
    }
  },
  {
    "id": "zimmer3",
    "num": "03",
    "name": "Zimmer 3",
    "area": "13,88 m²",
    "resident": "Laura",
    "emoji": "👩‍🎨",
    "tags": [
      "Biologie",
      "Ordnung",
      "Fleiß"
    ],
    "points": [
      {
        "x": 493,
        "y": 417
      },
      {
        "x": 488,
        "y": 272
      },
      {
        "x": 571,
        "y": 268
      },
      {
        "x": 576,
        "y": 417
      }
    ]
  },
  {
    "id": "zimmer4",
    "num": "04",
    "name": "Zimmer 4",
    "area": "12,74 m²",
    "resident": "Emil",
    "emoji": "🧔",
    "photo": "emil.png",
    "tags": [
      "Hardtrance",
      "Fitness",
      "Franzose"
    ],
    "links": {
      "soundcloud": "https://soundcloud.com/user-68409309/sets"
    },
    "points": [
      {
        "x": 584,
        "y": 420
      },
      {
        "x": 580,
        "y": 299
      },
      {
        "x": 673,
        "y": 298
      },
      {
        "x": 675,
        "y": 355
      },
      {
        "x": 696,
        "y": 355
      },
      {
        "x": 701,
        "y": 458
      },
      {
        "x": 686,
        "y": 460
      },
      {
        "x": 686,
        "y": 483
      },
      {
        "x": 648,
        "y": 483
      },
      {
        "x": 647,
        "y": 460
      },
      {
        "x": 619,
        "y": 460
      },
      {
        "x": 618,
        "y": 420
      }
    ]
  },
  {
    "id": "zimmer5",
    "num": "05",
    "name": "Wohnzimmer",
    "area": "9,50 m²",
    "resident": "—",
    "lore": "Meistens trifft man Laura an wie sie Grey's Anatomy guckt oder irgend so ein Scheiß.",
    "points": [
      {
        "x": 529,
        "y": 468
      },
      {
        "x": 642,
        "y": 468
      },
      {
        "x": 643,
        "y": 488
      },
      {
        "x": 685,
        "y": 487
      },
      {
        "x": 690,
        "y": 554
      },
      {
        "x": 579,
        "y": 554
      },
      {
        "x": 579,
        "y": 519
      },
      {
        "x": 531,
        "y": 520
      }
    ]
  },
  {
    "id": "kueche",
    "num": "—",
    "name": "Küche",
    "area": "—",
    "resident": "—",
    "points": [
      {
        "x": 422,
        "y": 555
      },
      {
        "x": 421,
        "y": 469
      },
      {
        "x": 335,
        "y": 470
      },
      {
        "x": 337,
        "y": 556
      }
    ]
  },
  {
    "id": "bad",
    "num": "—",
    "name": "Bad",
    "area": "—",
    "resident": "—",
    "points": [
      {
        "x": 330,
        "y": 557
      },
      {
        "x": 329,
        "y": 470
      },
      {
        "x": 316,
        "y": 472
      },
      {
        "x": 315,
        "y": 462
      },
      {
        "x": 320,
        "y": 462
      },
      {
        "x": 317,
        "y": 421
      },
      {
        "x": 285,
        "y": 422
      },
      {
        "x": 287,
        "y": 558
      }
    ]
  },
  {
    "id": "dusche",
    "num": "—",
    "name": "Dusche/WC",
    "area": "—",
    "resident": "—",
    "points": [
      {
        "x": 575,
        "y": 554
      },
      {
        "x": 574,
        "y": 527
      },
      {
        "x": 517,
        "y": 526
      },
      {
        "x": 516,
        "y": 468
      },
      {
        "x": 475,
        "y": 469
      },
      {
        "x": 479,
        "y": 557
      }
    ],
    "labelOffset": {
      "x": 0,
      "y": 21
    }
  },
  {
    "id": "flur",
    "num": "—",
    "name": "Flur",
    "area": "—",
    "resident": "—",
    "points": [
      {
        "x": 324,
        "y": 461
      },
      {
        "x": 325,
        "y": 425
      },
      {
        "x": 611,
        "y": 424
      },
      {
        "x": 613,
        "y": 461
      }
    ]
  }
];

let DOORS = [
  {
    "hinge": {
      "x": 460,
      "y": 423
    },
    "swing": {
      "x": 460,
      "y": 397
    },
    "open": false
  },
  {
    "hinge": {
      "x": 589,
      "y": 421
    },
    "swing": {
      "x": 589,
      "y": 398
    },
    "flip": true,
    "open": false
  },
  {
    "hinge": {
      "x": 516,
      "y": 421
    },
    "swing": {
      "x": 516,
      "y": 402
    },
    "flip": true,
    "open": false
  },
  {
    "hinge": {
      "x": 545,
      "y": 464
    },
    "swing": {
      "x": 546,
      "y": 491
    },
    "open": false
  },
  {
    "hinge": {
      "x": 486,
      "y": 465
    },
    "swing": {
      "x": 487,
      "y": 490
    },
    "open": false
  },
  {
    "hinge": {
      "x": 371,
      "y": 466
    },
    "swing": {
      "x": 372,
      "y": 488
    },
    "open": false
  },
  {
    "hinge": {
      "x": 333,
      "y": 423
    },
    "swing": {
      "x": 333,
      "y": 403
    },
    "flip": true,
    "open": false
  },
  {
    "hinge": {
      "x": 322,
      "y": 456
    },
    "swing": {
      "x": 305,
      "y": 456
    },
    "flip": true,
    "open": false
  },
  {
    "hinge": {
      "x": 438,
      "y": 464
    },
    "swing": {
      "x": 437,
      "y": 441
    },
    "flip": true,
    "open": false
  }
];
let WINDOWS = [
  {
    "a": {
      "x": 265,
      "y": 362
    },
    "b": {
      "x": 266,
      "y": 413
    },
    "open": false
  },
  {
    "a": {
      "x": 421,
      "y": 265
    },
    "b": {
      "x": 455,
      "y": 264
    },
    "open": false
  },
  {
    "a": {
      "x": 513,
      "y": 268
    },
    "b": {
      "x": 546,
      "y": 267
    },
    "open": true
  },
  {
    "a": {
      "x": 701,
      "y": 359
    },
    "b": {
      "x": 702,
      "y": 392
    },
    "open": false
  },
  {
    "a": {
      "x": 703,
      "y": 415
    },
    "b": {
      "x": 704,
      "y": 455
    },
    "open": false
  },
  {
    "a": {
      "x": 646,
      "y": 556
    },
    "b": {
      "x": 610,
      "y": 556
    },
    "open": false
  },
  {
    "a": {
      "x": 361,
      "y": 558
    },
    "b": {
      "x": 395,
      "y": 559
    },
    "open": false
  },
  {
    "a": {
      "x": 299,
      "y": 559
    },
    "b": {
      "x": 323,
      "y": 559
    },
    "open": false
  },
  {
    "a": {
      "x": 283,
      "y": 434
    },
    "b": {
      "x": 284,
      "y": 453
    },
    "open": false
  }
];
let FURNITURE = [
  {
    "id": "z1-bett",
    "name": "Bett",
    "imgSrc": "bed.png",
    "x": 275.5,
    "y": 293.74545454545455,
    "w": 76,
    "h": 52.50909090909091,
    "rotation": 0,
    "locked": true
  },
  {
    "id": "z1-desk",
    "name": "Schreibtisch",
    "imgSrc": "assets/desk-with-chair.png",
    "x": 348.4825439679256,
    "y": 369.9860351743405,
    "w": 60.0349120641488,
    "h": 48.027929651319035,
    "rotation": 90.28647651027707,
    "locked": true
  },
  {
    "id": "z2-bett",
    "name": "Bett",
    "imgSrc": "bed.png",
    "x": 380.99300271896385,
    "y": 270.7769836967386,
    "w": 73.01399456207231,
    "h": 50.44603260652269,
    "rotation": -0.7660089719917806,
    "locked": true
  },
  {
    "id": "z2-desk",
    "name": "Schreibtisch",
    "imgSrc": "assets/desk-with-chair.png",
    "x": 432.5,
    "y": 263.8,
    "w": 48.00000000000001,
    "h": 38.400000000000006,
    "rotation": 0,
    "locked": true
  },
  {
    "id": "z3-bett",
    "name": "Bett",
    "imgSrc": "bed.png",
    "x": 472.17011001379626,
    "y": 268.13571237316836,
    "w": 80.65977997240743,
    "h": 55.728575253663315,
    "rotation": -2.2067892080460076,
    "locked": true
  },
  {
    "id": "z3-desk",
    "name": "Schreibtisch",
    "imgSrc": "assets/desk-with-chair.png",
    "x": 529.0016164281986,
    "y": 369.40129314255887,
    "w": 58.996767143602796,
    "h": 47.19741371488223,
    "rotation": 87.69627786047216,
    "locked": true
  },
  {
    "id": "z4-bett",
    "name": "Bett",
    "imgSrc": "bed.png",
    "x": 629.6247295366966,
    "y": 373.140722225354,
    "w": 77.75054092660682,
    "h": 53.718555549291985,
    "rotation": 89.09760689892042,
    "locked": true
  },
  {
    "id": "z4-desk",
    "name": "Schreibtisch",
    "imgSrc": "assets/desk-with-chair.png",
    "x": 630.7755309777881,
    "y": 300.22042478223045,
    "w": 59.44893804442392,
    "h": 47.55915043553914,
    "rotation": 88.676567047709,
    "locked": true
  },
  {
    "id": "f-couch",
    "name": "Couch",
    "imgSrc": "couch.png",
    "x": 645,
    "y": 510,
    "w": 57,
    "h": 31,
    "rotation": 90,
    "locked": true
  },
  {
    "id": "wz-tv",
    "name": "TV",
    "imgSrc": "assets/tv.png",
    "x": 576,
    "y": 511,
    "w": 28,
    "h": 28,
    "rotation": 0,
    "locked": true
  },
  {
    "id": "kue-kaffee",
    "name": "Kaffeemaschine",
    "imgSrc": "assets/coffee.png",
    "x": 334.5,
    "y": 520.5,
    "w": 27,
    "h": 27,
    "rotation": 0,
    "locked": true
  },
  {
    "id": "kue-fridge",
    "name": "Kühlschrank",
    "imgSrc": "assets/fridge.png",
    "x": 336.53883698095694,
    "y": 485.6466043771484,
    "w": 28.922326038086066,
    "h": 34.70679124570328,
    "rotation": 91.1181233701247,
    "locked": true
  },
  {
    "id": "bad-wanne",
    "name": "Badewanne",
    "imgSrc": "assets/bathtub.png",
    "x": 282.5,
    "y": 476.52777777777777,
    "w": 67,
    "h": 40.94444444444444,
    "rotation": 0,
    "locked": true
  },
  {
    "id": "bad-sink",
    "name": "Waschbecken",
    "imgSrc": "assets/sink.png",
    "x": 292,
    "y": 419,
    "w": 30,
    "h": 22,
    "rotation": 0,
    "locked": true
  },
  {
    "id": "duc-toilet",
    "name": "Toilette",
    "imgSrc": "assets/toilet.png",
    "x": 495,
    "y": 495,
    "w": 24,
    "h": 30,
    "rotation": 91.50743575877499,
    "locked": true
  },
  {
    "id": "duc-shower",
    "name": "Dusche",
    "imgSrc": "assets/shower.png",
    "x": 546.078420032069,
    "y": 526.078420032069,
    "w": 27.843159935862076,
    "h": 27.843159935862076,
    "rotation": 178.50341920698094,
    "locked": true
  },
  {
    "id": "misc-trash",
    "name": "Mülleimer",
    "imgSrc": "assets/trashcan.png",
    "x": 631,
    "y": 630,
    "w": 87,
    "h": 111,
    "rotation": 0,
    "locked": true
  },
  {
    "id": "pl-n1",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 268,
    "y": 336,
    "w": 39,
    "h": 39,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0,
        "y": 0.6667
      },
      {
        "x": 0.3333,
        "y": 0.6667
      },
      {
        "x": 0.3333,
        "y": 1
      },
      {
        "x": 0,
        "y": 1
      }
    ]
  },
  {
    "id": "pl-n2",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 242,
    "y": 392,
    "w": 39,
    "h": 39,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0.6667,
        "y": 0
      },
      {
        "x": 1,
        "y": 0
      },
      {
        "x": 1,
        "y": 0.3333
      },
      {
        "x": 0.6667,
        "y": 0.3333
      }
    ]
  },
  {
    "id": "pl-a1",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 443,
    "y": 272,
    "w": 39,
    "h": 39,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0.3333,
        "y": 0
      },
      {
        "x": 0.6667,
        "y": 0
      },
      {
        "x": 0.6667,
        "y": 0.3333
      },
      {
        "x": 0.3333,
        "y": 0.3333
      }
    ]
  },
  {
    "id": "pl-a2",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 393,
    "y": 379,
    "w": 42,
    "h": 42,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0.6667,
        "y": 0.6667
      },
      {
        "x": 1,
        "y": 0.6667
      },
      {
        "x": 1,
        "y": 1
      },
      {
        "x": 0.6667,
        "y": 1
      }
    ]
  },
  {
    "id": "pl-l1",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 488,
    "y": 259,
    "w": 39,
    "h": 39,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0,
        "y": 0.3333
      },
      {
        "x": 0.3333,
        "y": 0.3333
      },
      {
        "x": 0.3333,
        "y": 0.6667
      },
      {
        "x": 0,
        "y": 0.6667
      }
    ]
  },
  {
    "id": "pl-l2",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 532,
    "y": 246,
    "w": 39,
    "h": 39,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0.6667,
        "y": 0.6667
      },
      {
        "x": 1,
        "y": 0.6667
      },
      {
        "x": 1,
        "y": 1
      },
      {
        "x": 0.6667,
        "y": 1
      }
    ]
  },
  {
    "id": "pl-l3",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 473,
    "y": 328,
    "w": 42,
    "h": 42,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0.3333,
        "y": 0
      },
      {
        "x": 0.6667,
        "y": 0
      },
      {
        "x": 0.6667,
        "y": 0.3333
      },
      {
        "x": 0.3333,
        "y": 0.3333
      }
    ]
  },
  {
    "id": "pl-l4",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 488,
    "y": 354,
    "w": 39,
    "h": 39,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0,
        "y": 0
      },
      {
        "x": 0.3333,
        "y": 0
      },
      {
        "x": 0.3333,
        "y": 0.3333
      },
      {
        "x": 0,
        "y": 0.3333
      }
    ]
  },
  {
    "id": "pl-l5",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 459,
    "y": 364,
    "w": 42,
    "h": 42,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0.6667,
        "y": 0.3333
      },
      {
        "x": 1,
        "y": 0.3333
      },
      {
        "x": 1,
        "y": 0.6667
      },
      {
        "x": 0.6667,
        "y": 0.6667
      }
    ]
  },
  {
    "id": "pl-l6",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 475,
    "y": 374,
    "w": 39,
    "h": 39,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0.3333,
        "y": 0.6667
      },
      {
        "x": 0.6667,
        "y": 0.6667
      },
      {
        "x": 0.6667,
        "y": 1
      },
      {
        "x": 0.3333,
        "y": 1
      }
    ]
  },
  {
    "id": "pl-l7",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 559,
    "y": 303,
    "w": 39,
    "h": 39,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0,
        "y": 0.6667
      },
      {
        "x": 0.3333,
        "y": 0.6667
      },
      {
        "x": 0.3333,
        "y": 1
      },
      {
        "x": 0,
        "y": 1
      }
    ]
  },
  {
    "id": "pl-l8",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 530,
    "y": 353,
    "w": 42,
    "h": 42,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0.6667,
        "y": 0
      },
      {
        "x": 1,
        "y": 0
      },
      {
        "x": 1,
        "y": 0.3333
      },
      {
        "x": 0.6667,
        "y": 0.3333
      }
    ]
  },
  {
    "id": "pl-l9",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 546,
    "y": 366,
    "w": 39,
    "h": 39,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0.3333,
        "y": 0.3333
      },
      {
        "x": 0.6667,
        "y": 0.3333
      },
      {
        "x": 0.6667,
        "y": 0.6667
      },
      {
        "x": 0.3333,
        "y": 0.6667
      }
    ]
  },
  {
    "id": "pl-l10",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 559,
    "y": 399,
    "w": 36,
    "h": 36,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0,
        "y": 0
      },
      {
        "x": 0.3333,
        "y": 0
      },
      {
        "x": 0.3333,
        "y": 0.3333
      },
      {
        "x": 0,
        "y": 0.3333
      }
    ]
  },
  {
    "id": "pl-e1",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 619,
    "y": 418,
    "w": 36,
    "h": 36,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0,
        "y": 0.6667
      },
      {
        "x": 0.3333,
        "y": 0.6667
      },
      {
        "x": 0.3333,
        "y": 1
      },
      {
        "x": 0,
        "y": 1
      }
    ]
  },
  {
    "id": "pl-e2",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 619,
    "y": 434,
    "w": 39,
    "h": 39,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0.3333,
        "y": 0.3333
      },
      {
        "x": 0.6667,
        "y": 0.3333
      },
      {
        "x": 0.6667,
        "y": 0.6667
      },
      {
        "x": 0.3333,
        "y": 0.6667
      }
    ]
  },
  {
    "id": "pl-e3",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 620,
    "y": 441,
    "w": 36,
    "h": 36,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0.6667,
        "y": 0
      },
      {
        "x": 1,
        "y": 0
      },
      {
        "x": 1,
        "y": 0.3333
      },
      {
        "x": 0.6667,
        "y": 0.3333
      }
    ]
  },
  {
    "id": "pl-e4",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 657,
    "y": 440,
    "w": 39,
    "h": 39,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0,
        "y": 0.3333
      },
      {
        "x": 0.3333,
        "y": 0.3333
      },
      {
        "x": 0.3333,
        "y": 0.6667
      },
      {
        "x": 0,
        "y": 0.6667
      }
    ]
  },
  {
    "id": "pl-e5",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 657,
    "y": 421,
    "w": 36,
    "h": 36,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0.3333,
        "y": 0.6667
      },
      {
        "x": 0.6667,
        "y": 0.6667
      },
      {
        "x": 0.6667,
        "y": 1
      },
      {
        "x": 0.3333,
        "y": 1
      }
    ]
  },
  {
    "id": "pl-e6",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 659,
    "y": 434,
    "w": 33,
    "h": 33,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0.6667,
        "y": 0.6667
      },
      {
        "x": 1,
        "y": 0.6667
      },
      {
        "x": 1,
        "y": 1
      },
      {
        "x": 0.6667,
        "y": 1
      }
    ]
  },
  {
    "id": "pl-e7",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 688,
    "y": 443,
    "w": 36,
    "h": 36,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0,
        "y": 0
      },
      {
        "x": 0.3333,
        "y": 0
      },
      {
        "x": 0.3333,
        "y": 0.3333
      },
      {
        "x": 0,
        "y": 0.3333
      }
    ]
  },
  {
    "id": "pl-e8",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 609,
    "y": 460,
    "w": 39,
    "h": 39,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0.3333,
        "y": 0
      },
      {
        "x": 0.6667,
        "y": 0
      },
      {
        "x": 0.6667,
        "y": 0.3333
      },
      {
        "x": 0.3333,
        "y": 0.3333
      }
    ]
  },
  {
    "id": "pl-e9",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 611,
    "y": 453,
    "w": 36,
    "h": 36,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0.6667,
        "y": 0.3333
      },
      {
        "x": 1,
        "y": 0.3333
      },
      {
        "x": 1,
        "y": 0.6667
      },
      {
        "x": 0.6667,
        "y": 0.6667
      }
    ]
  },
  {
    "id": "pl-e10",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 647,
    "y": 444,
    "w": 39,
    "h": 39,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0,
        "y": 0.6667
      },
      {
        "x": 0.3333,
        "y": 0.6667
      },
      {
        "x": 0.3333,
        "y": 1
      },
      {
        "x": 0,
        "y": 1
      }
    ]
  },
  {
    "id": "pl-e11",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 650,
    "y": 457,
    "w": 33,
    "h": 33,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0.3333,
        "y": 0.3333
      },
      {
        "x": 0.6667,
        "y": 0.3333
      },
      {
        "x": 0.6667,
        "y": 0.6667
      },
      {
        "x": 0.3333,
        "y": 0.6667
      }
    ]
  },
  {
    "id": "pl-e12",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 647,
    "y": 439,
    "w": 36,
    "h": 36,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0.6667,
        "y": 0.6667
      },
      {
        "x": 1,
        "y": 0.6667
      },
      {
        "x": 1,
        "y": 1
      },
      {
        "x": 0.6667,
        "y": 1
      }
    ]
  },
  {
    "id": "pl-e13",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 682,
    "y": 456,
    "w": 39,
    "h": 39,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0,
        "y": 0.3333
      },
      {
        "x": 0.3333,
        "y": 0.3333
      },
      {
        "x": 0.3333,
        "y": 0.6667
      },
      {
        "x": 0,
        "y": 0.6667
      }
    ]
  },
  {
    "id": "pl-e14",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 678,
    "y": 433,
    "w": 36,
    "h": 36,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0.3333,
        "y": 0.6667
      },
      {
        "x": 0.6667,
        "y": 0.6667
      },
      {
        "x": 0.6667,
        "y": 1
      },
      {
        "x": 0.3333,
        "y": 1
      }
    ]
  },
  {
    "id": "pl-e15",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 593,
    "y": 474,
    "w": 33,
    "h": 33,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0.6667,
        "y": 0
      },
      {
        "x": 1,
        "y": 0
      },
      {
        "x": 1,
        "y": 0.3333
      },
      {
        "x": 0.6667,
        "y": 0.3333
      }
    ]
  },
  {
    "id": "pl-e16",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 627,
    "y": 474,
    "w": 36,
    "h": 36,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0,
        "y": 0
      },
      {
        "x": 0.3333,
        "y": 0
      },
      {
        "x": 0.3333,
        "y": 0.3333
      },
      {
        "x": 0,
        "y": 0.3333
      }
    ]
  },
  {
    "id": "pl-e17",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 626,
    "y": 472,
    "w": 39,
    "h": 39,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0.3333,
        "y": 0
      },
      {
        "x": 0.6667,
        "y": 0
      },
      {
        "x": 0.6667,
        "y": 0.3333
      },
      {
        "x": 0.3333,
        "y": 0.3333
      }
    ]
  },
  {
    "id": "pl-e18",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 632,
    "y": 464,
    "w": 33,
    "h": 33,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0.6667,
        "y": 0.3333
      },
      {
        "x": 1,
        "y": 0.3333
      },
      {
        "x": 1,
        "y": 0.6667
      },
      {
        "x": 0.6667,
        "y": 0.6667
      }
    ]
  },
  {
    "id": "pl-e19",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 591,
    "y": 301,
    "w": 42,
    "h": 42,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0,
        "y": 0.3333
      },
      {
        "x": 0.3333,
        "y": 0.3333
      },
      {
        "x": 0.3333,
        "y": 0.6667
      },
      {
        "x": 0,
        "y": 0.6667
      }
    ]
  },
  {
    "id": "pl-e20",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 636,
    "y": 286,
    "w": 39,
    "h": 39,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0.6667,
        "y": 0.6667
      },
      {
        "x": 1,
        "y": 0.6667
      },
      {
        "x": 1,
        "y": 1
      },
      {
        "x": 0.6667,
        "y": 1
      }
    ]
  },
  {
    "id": "pl-f1",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 328,
    "y": 410,
    "w": 36,
    "h": 36,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0,
        "y": 0.6667
      },
      {
        "x": 0.3333,
        "y": 0.6667
      },
      {
        "x": 0.3333,
        "y": 1
      },
      {
        "x": 0,
        "y": 1
      }
    ]
  },
  {
    "id": "pl-f2",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 581,
    "y": 433,
    "w": 33,
    "h": 33,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0.3333,
        "y": 0
      },
      {
        "x": 0.6667,
        "y": 0
      },
      {
        "x": 0.6667,
        "y": 0.3333
      },
      {
        "x": 0.3333,
        "y": 0.3333
      }
    ]
  },
  {
    "id": "pl-k1",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 337,
    "y": 526,
    "w": 42,
    "h": 42,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0.6667,
        "y": 0.3333
      },
      {
        "x": 1,
        "y": 0.3333
      },
      {
        "x": 1,
        "y": 0.6667
      },
      {
        "x": 0.6667,
        "y": 0.6667
      }
    ]
  },
  {
    "id": "pl-k2",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 401,
    "y": 541,
    "w": 39,
    "h": 39,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0,
        "y": 0
      },
      {
        "x": 0.3333,
        "y": 0
      },
      {
        "x": 0.3333,
        "y": 0.3333
      },
      {
        "x": 0,
        "y": 0.3333
      }
    ]
  },
  {
    "id": "pl-w1",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 600,
    "y": 524,
    "w": 42,
    "h": 42,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0.3333,
        "y": 0.3333
      },
      {
        "x": 0.6667,
        "y": 0.3333
      },
      {
        "x": 0.6667,
        "y": 0.6667
      },
      {
        "x": 0.3333,
        "y": 0.6667
      }
    ]
  },
  {
    "id": "pl-w2",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 609,
    "y": 538,
    "w": 39,
    "h": 39,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0.6667,
        "y": 0
      },
      {
        "x": 1,
        "y": 0
      },
      {
        "x": 1,
        "y": 0.3333
      },
      {
        "x": 0.6667,
        "y": 0.3333
      }
    ]
  },
  {
    "id": "pl-w3",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 538,
    "y": 509,
    "w": 42,
    "h": 42,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0,
        "y": 0.6667
      },
      {
        "x": 0.3333,
        "y": 0.6667
      },
      {
        "x": 0.3333,
        "y": 1
      },
      {
        "x": 0,
        "y": 1
      }
    ]
  },
  {
    "id": "pl-b1",
    "name": "Plant",
    "imgSrc": "plants.png",
    "x": 292,
    "y": 517,
    "w": 36,
    "h": 36,
    "rotation": 0,
    "locked": true,
    "clipPoints": [
      {
        "x": 0.3333,
        "y": 0.6667
      },
      {
        "x": 0.6667,
        "y": 0.6667
      },
      {
        "x": 0.6667,
        "y": 1
      },
      {
        "x": 0.3333,
        "y": 1
      }
    ]
  },
  {
    "id": "z1-couch",
    "name": "Couch",
    "imgSrc": "couch.png",
    "x": 350,
    "y": 305,
    "w": 57,
    "h": 31,
    "rotation": 86.09051903064915,
    "locked": true
  },
  {
    "id": "z4-couch",
    "name": "Couch",
    "imgSrc": "couch.png",
    "x": 565.0253052757462,
    "y": 309.3821835710198,
    "w": 62.949389448507716,
    "h": 34.23563285796034,
    "rotation": -91.9347838671995,
    "locked": true
  }
];
