# ⛏️ MINE RESCUE

**MINE RESCUE** is a 2D underground survival platformer built with pure HTML5, CSS3, JavaScript, the HTML5 Canvas API, Web Audio API, and Local Storage. No backend or build step is required.

## 🎮 Game Features

- 2D underground survival platformer.
- Four challenging playable levels.
- Keyboard and mobile touch controls.
- Player movement and jumping.
- Diamond collection and scoring system.
- Oxygen management.
- Trapped miner rescue missions.
- Different enemies and environmental hazards.
- Mine cart gameplay.
- Sound effects and cave ambience.
- Automatic progress saving using Local Storage.
- Level unlocking and progression.

## 🚀 How to Run the Game

### Option 1: Open Directly in a Browser

1. Open the `mine-rescue` folder.
2. Double-click `index.html` (or drag it into Chrome, Edge, or Firefox).

### Option 2: Run with VS Code Live Server

1. Open the `mine-rescue` folder in **Visual Studio Code**.
2. Install/open the **Live Server** extension.
3. Right-click `index.html` and choose **Open with Live Server**.

## 🎮 Controls

| Action | Keyboard | Mobile / Touch |
|---|---|---|
| Move Left / Right | `A` / `D` or `←` / `→` | On-screen `◀` / `▶` buttons |
| Jump | `Space` (or `W` / `↑`) | On-screen `▲` button |
| Rescue Miner / Interact | `Enter` | On-screen `⏎` button |
| Pause / Resume | `ESC` | Top-right `⏸` button |
| Toggle Sound | Menu / HUD Sound Button | Top-right `🔊` button |

## 🌍 Levels & Progression

The game contains four levels with increasing difficulty.

### Level 1 – Abandoned Mine
Learn movement, jumping across gaps, collecting diamonds, refilling oxygen, rescuing a trapped miner, and unlocking the exit blast door with the key.

### Level 2 – Collapsing Caverns
Navigate crumbling wooden bridges above magma pools, dodge ceiling falling rocks and cave enemies, manage faster oxygen depletion, rescue the trapped miner, and reach the exit.

### Level 3 – Deep Rail Crossing
Moderate challenge — ride the mine cart across the chasm, evade bats and crawlers, rescue 2 trapped miners, grab the upper-ledge key, and unlock the sector exit.

### Level 4 – Abyssal Core Escape
Final extraction — survive moving saw-drills, collapsing platforms, and falling rocks while rescuing all 3 trapped miners and climbing to the upper blast exit.

**Level Progression:** Completing each level unlocks the next (1 → 2 → 3 → 4).

High scores, unlocked sectors, completed levels, and sound preferences are saved automatically in `localStorage`.

## 🏆 Scoring System

| Activity | Points |
|---|---:|
| Diamond | +100 |
| Exit Key | +250 |
| Trapped Miner Rescued | +500 |
| Level Clear Bonus | +500 × Level Number |
| Oxygen Bonus | +10 points per 1% remaining oxygen on exit |

## 🛠️ Technologies Used

- HTML5
- CSS3
- JavaScript
- HTML5 Canvas API
- Web Audio API
- Local Storage

## 📁 Project Structure

```text
mine-rescue/
├── index.html          # Main game page, HUD, and UI overlays
├── README.md           # Documentation and controls
├── css/
│   └── styles.css      # Responsive layout, HUD, menus, and touch controls
└── js/
    ├── storage.js      # Local Storage save/load for high scores & progression
    ├── audio.js        # Web Audio API cave ambience and sound effects
    ├── sprites.js      # Programmatic pixel-art tiles, characters, and hazards
    ├── entities.js     # Reusable player, enemy, hazard, and cart logic
    ├── levels.js       # Tile maps and entity layouts for Levels 1–4
    ├── game.js         # Core game loop, physics, collision, oxygen, scoring
    ├── ui.js           # Screen transitions, HUD updates, keyboard & touch input
    └── main.js         # Application bootstrap
```

## 👩‍💻 Developer

**Vidhya Bharathy P**

GitHub: [Vidhyabharathy29](https://github.com/Vidhyabharathy29)

## 🎮 Live Demo

[Play Mine Rescue](https://mine-rescue-rosy.vercel.app/)

## 📌 GitHub Repository

[View Mine Rescue Source Code](https://github.com/Vidhyabharathy29/Mine-Rescue)

---

**Mine Rescue – Explore the underground, overcome challenges, and rescue the trapped miners!**
