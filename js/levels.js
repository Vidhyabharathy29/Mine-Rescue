(function (global) {
  'use strict';

  const LEVEL_DEFINITIONS = [
    {
      id: 1,
      name: 'LEVEL 1: ABANDONED MINE',
      shortName: 'SECTOR 1',
      subtitle: 'Abandoned Mine',
      description: 'Learn movement, jumping, oxygen management, and rescue your first trapped miner.',
      oxygenDrain: 1.5,
      bgTint: '#0f4c46',
      crystalColor: '#22d3ee',
      spawn: { col: 2, row: 14 },
      exit: { col: 56, row: 14 },
      signs: [
        { col: 3, row: 12, text: 'A/D or Arrows: Move' },
        { col: 11, row: 12, text: 'SPACE: Jump' },
        { col: 23, row: 11, text: 'Grab O2 & Diamonds' },
        { col: 31, row: 6, text: 'Press Enter near Miner!' },
        { col: 51, row: 11, text: 'Get Key -> Exit' }
      ],
      grid: [
        '############################################################',
        '#..L.............L.............L..............L..........L.#',
        '#..........................................................#',
        '#..........................................................#',
        '#..........................................................#',
        '#..........................................................#',
        '#..........................................................#',
        '#..........................................................#',
        '#..................PPPP..PPPP...PPPP.......................#',
        '#..............PPP.......................PPP.......PPPP....#',
        '#..........PPP.............................................#',
        '#....B.........................B...............PPP.........#',
        '#....B.....PP..................B...........................#',
        '#....B....G...........G........B.....G.....................#',
        '#....B...###.........###.......B....###...........#....G...#',
        '###########..####..######..######..#####...#################',
        '###########..####..######..######..#####...#################',
        '############################################################'
      ],
      miners: [
        { col: 33, row: 7, name: 'Sam' }
      ],
      collectibles: [
        { kind: 'diamond', col: 11, row: 9 },
        { kind: 'diamond', col: 15, row: 8 },
        { kind: 'diamond', col: 20, row: 7 },
        { kind: 'oxygen', col: 25, row: 14 },
        { kind: 'diamond', col: 30, row: 14 },
        { kind: 'diamond', col: 41, row: 14 },
        { kind: 'oxygen', col: 48, row: 10 },
        { kind: 'key', col: 53, row: 8 },
        { kind: 'diamond', col: 54, row: 13 }
      ],
      enemies: [],
      fallingRocks: [],
      collapsingPlatforms: [],
      mineCarts: []
    },
    {
      id: 2,
      name: 'LEVEL 2: COLLAPSING CAVERNS',
      shortName: 'SECTOR 2',
      subtitle: 'Collapsing Caverns',
      description: 'Cross crumbling bridges over magma, dodge falling boulders and cave creatures.',
      oxygenDrain: 2.1,
      bgTint: '#0c3f3d',
      crystalColor: '#a78bfa',
      spawn: { col: 2, row: 14 },
      exit: { col: 68, row: 14 },
      signs: [
        { col: 10, row: 12, text: 'Cracked Bridges Fall!' },
        { col: 28, row: 10, text: 'Watch Ceiling Rocks!' }
      ],
      grid: [
        '########################################################################',
        '#..L...........L..............L..............L..............L........L.#',
        '#......................................................................#',
        '#......................................................................#',
        '#......................................................................#',
        '#......................................................................#',
        '#...................................................PPPP...............#',
        '#..............................................PPP........PPP..........#',
        '#.....................PPPP................PPP..........................#',
        '#................PPP...................................................#',
        '#...........PPP..................B.................G...................#',
        '#....B.................G.........B..........PPP........................#',
        '#....B.......####................B.....................................#',
        '#....B..G..................G.............G.....................G.......#',
        '#.......#....####.............######..........######...................#',
        '#########~~~~~~~~~~#########~~~~~~~~~~~#####~~~~~~~~~#####~~############',
        '#########~~~~~~~~~~#########~~~~~~~~~~~#####~~~~~~~~~#####~~############',
        '########################################################################'
      ],
      miners: [
        { col: 23, row: 7, name: 'Elena' }
      ],
      collectibles: [
        { kind: 'diamond', col: 14, row: 11 },
        { kind: 'oxygen', col: 21, row: 14 },
        { kind: 'diamond', col: 25, row: 7 },
        { kind: 'medkit', col: 32, row: 13 },
        { kind: 'diamond', col: 40, row: 14 },
        { kind: 'oxygen', col: 45, row: 10 },
        { kind: 'key', col: 53, row: 5 },
        { kind: 'diamond', col: 59, row: 6 },
        { kind: 'oxygen', col: 62, row: 14 },
        { kind: 'diamond', col: 65, row: 14 }
      ],
      enemies: [
        { kind: 'bat', col: 13, row: 8, minCol: 10, maxCol: 18, vx: 82, vy: 0, damage: 20 },
        { kind: 'crawler', col: 22, row: 14, minCol: 20, maxCol: 26, vx: 60, damage: 20 },
        { kind: 'bat', col: 34, row: 9, minCol: 30, maxCol: 40, vx: 90, vy: 0, damage: 20 },
        { kind: 'crawler', col: 54, row: 14, minCol: 53, maxCol: 57, vx: 70, damage: 20 }
      ],
      fallingRocks: [
        { col: 27, row: 2, damage: 25 },
        { col: 36, row: 2, damage: 25 },
        { col: 47, row: 2, damage: 25 },
        { col: 61, row: 2, damage: 25 }
      ],
      collapsingPlatforms: [
        { col: 10, row: 15, widthTiles: 3 },
        { col: 15, row: 15, widthTiles: 3 },
        { col: 29, row: 15, widthTiles: 3 },
        { col: 33, row: 14, widthTiles: 3 },
        { col: 37, row: 15, widthTiles: 2 },
        { col: 45, row: 15, widthTiles: 3 },
        { col: 49, row: 15, widthTiles: 3 }
      ],
      mineCarts: []
    },
    {
      id: 3,
      name: 'LEVEL 3: DEEP RAIL CROSSING',
      shortName: 'SECTOR 3',
      subtitle: 'Deep Rail Crossing',
      description: 'Ride the mine cart over the chasm, rescue 2 trapped miners, and unlock the sector exit.',
      oxygenDrain: 2.1,
      bgTint: '#093233',
      crystalColor: '#22d3ee',
      spawn: { col: 2, row: 14 },
      exit: { col: 78, row: 14 },
      signs: [
        { col: 24, row: 11, text: 'Ride the Mine Cart!' },
        { col: 62, row: 7, text: 'Grab Key above!' }
      ],
      grid: [
        '##################################################################################',
        '#..L............L...............L...............L...............L..............L.#',
        '#................................................................................#',
        '#................................................................................#',
        '#................................................................................#',
        '#................................................................................#',
        '#................................................................................#',
        '#..............PPPP..............................................................#',
        '#..........PPP.............................................PPPP..................#',
        '#......................................................PPP......PPP..............#',
        '#......PPP.........................................PPP...........................#',
        '#...........................G.............G...............B......................#',
        '#.........................................................B......................#',
        '#....B....................................................B......................#',
        '#....B..G.................................................B........G.............#',
        '###########..####..########~~~~~~~~~~~~~~~~~~~~~~#########~~##############..######',
        '###########..####..########~~~~~~~~~~~~~~~~~~~~~~#########~~##############..######',
        '##################################################################################'
      ],
      miners: [
        { col: 16, row: 6, name: 'Marcus' },
        { col: 53, row: 14, name: 'Priya' }
      ],
      collectibles: [
        { kind: 'diamond', col: 7, row: 9 },
        { kind: 'oxygen', col: 11, row: 14 },
        { kind: 'diamond', col: 18, row: 6 },
        { kind: 'medkit', col: 24, row: 14 },
        { kind: 'diamond', col: 33, row: 11 },
        { kind: 'diamond', col: 41, row: 11 },
        { kind: 'oxygen', col: 50, row: 14 },
        { kind: 'medkit', col: 56, row: 14 },
        { kind: 'key', col: 61, row: 7 },
        { kind: 'diamond', col: 65, row: 8 },
        { kind: 'oxygen', col: 70, row: 14 },
        { kind: 'diamond', col: 74, row: 14 }
      ],
      enemies: [
        { kind: 'crawler', col: 21, row: 14, minCol: 19, maxCol: 25, vx: 72, damage: 20 },
        { kind: 'bat', col: 34, row: 7, minCol: 29, maxCol: 43, vx: 88, vy: 0, damage: 20 },
        { kind: 'crawler', col: 68, row: 14, minCol: 66, maxCol: 72, vx: 78, damage: 20 },
        { kind: 'bat', col: 63, row: 11, minCol: 60, maxCol: 69, vx: -85, vy: 0, damage: 20 }
      ],
      fallingRocks: [
        { col: 22, row: 2, damage: 25 },
        { col: 67, row: 2, damage: 25 }
      ],
      collapsingPlatforms: [
        { col: 11, row: 15, widthTiles: 2 },
        { col: 58, row: 15, widthTiles: 2 },
        { col: 74, row: 15, widthTiles: 2 }
      ],
      mineCarts: [
        { startCol: 27, row: 14, minCol: 27, maxCol: 47, speed: 95 }
      ]
    },

    {
      id: 4,
      name: 'LEVEL 4: ABYSSAL CORE ESCAPE',
      shortName: 'SECTOR 4',
      subtitle: 'Abyssal Core Escape',
      description: 'Final extraction: rescue all 3 miners, survive moving saws and collapsing shafts, and reach the upper exit.',
      oxygenDrain: 2.5,
      bgTint: '#06282a',
      crystalColor: '#34d399',
      spawn: { col: 2, row: 14 },
      exit: { col: 80, row: 8 },
      signs: [
        { col: 25, row: 11, text: 'Time Your Cart Jump!' },
        { col: 71, row: 11, text: 'Final Climb to Exit!' }
      ],
      grid: [
        '####################################################################################',
        '#..L............L...............L...............L...............L...............L..#',
        '#..................................................................................#',
        '#..................................................................................#',
        '#..................................................................................#',
        '#..................................................................................#',
        '#...............PPPP.......................................PPPPP...................#',
        '#............PPP...................................................................#',
        '#.............................................................PPP..PPP.............#',
        '#.........PPP..............................................................#######.#',
        '#..................................................................................#',
        '#......PPP...................G.............G.........................PPP...........#',
        '#.........................................................B........................#',
        '#....B....................................................B..................PPP...#',
        '#....B..G.................................................B........................#',
        '###########..####..########~~~~~~~~~~~~~~~~~~~~~~#########~~#####..#################',
        '###########..####..########~~~~~~~~~~~~~~~~~~~~~~#########~~#####..#################',
        '####################################################################################'
      ],
      miners: [
        { col: 16, row: 5, name: 'Carlos' },
        { col: 53, row: 14, name: 'Nadia' },
        { col: 69, row: 14, name: 'Viktor' }
      ],
      collectibles: [
        { kind: 'diamond', col: 7, row: 10 },
        { kind: 'oxygen', col: 11, row: 14 },
        { kind: 'diamond', col: 18, row: 5 },
        { kind: 'medkit', col: 24, row: 14 },
        { kind: 'diamond', col: 33, row: 11 },
        { kind: 'diamond', col: 41, row: 11 },
        { kind: 'oxygen', col: 50, row: 14 },
        { kind: 'medkit', col: 56, row: 14 },
        { kind: 'diamond', col: 65, row: 7 },
        { kind: 'oxygen', col: 62, row: 5 },
        { kind: 'key', col: 60, row: 5 },
        { kind: 'oxygen', col: 72, row: 14 },
        { kind: 'medkit', col: 74, row: 14 },
        { kind: 'diamond', col: 78, row: 11 }
      ],
      enemies: [
        { kind: 'crawler', col: 21, row: 14, minCol: 19, maxCol: 25, vx: 82, damage: 22 },
        { kind: 'bat', col: 31, row: 10, minCol: 28, maxCol: 37, vx: 104, vy: 0, damage: 20 },
        { kind: 'bat', col: 41, row: 9, minCol: 38, maxCol: 47, vx: -108, vy: 0, damage: 20 },
        { kind: 'saw', col: 50, row: 14, minCol: 49, maxCol: 52, vx: 88, vy: 0, damage: 25 },
        { kind: 'crawler', col: 71, row: 14, minCol: 68, maxCol: 76, vx: 92, damage: 22 },
        { kind: 'saw', col: 75, row: 11, minCol: 75, maxCol: 75, minRow: 10, maxRow: 13, vx: 0, vy: 76, damage: 25 }
      ],
      fallingRocks: [
        { col: 22, row: 2, damage: 28 },
        { col: 54, row: 2, damage: 28 },
        { col: 68, row: 2, damage: 28 }
      ],
      collapsingPlatforms: [
        { col: 11, row: 15, widthTiles: 2 },
        { col: 58, row: 15, widthTiles: 2 },
        { col: 65, row: 15, widthTiles: 2 },
        { col: 68, row: 10, widthTiles: 2 }
      ],
      mineCarts: [
        { startCol: 27, row: 14, minCol: 27, maxCol: 47, speed: 102 }
      ]
    }
  ];
  
  global.MineRescueLevels = LEVEL_DEFINITIONS;
})(window);
