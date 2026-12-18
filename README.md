# ASTERWAY — Open-world driving prototype

An original browser-based driving game prototype. This project is an early foundation, not a finished open-world game.

## Current prototype
- Three.js scene with a countryside test road, hills and trees
- Original fictional starter coupe
- Arcade-style acceleration, braking and steering
- Chase and hood cameras
- Keyboard controls and basic touch buttons
- FPS cap selector: 30 / 45 / 60 / 90 / 120 / Unlimited
- Low / Medium / High rendering presets

## Run locally
Requires Node.js 18+.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Controls
- W / Up: accelerate
- S / Down: reverse
- A / Left and D / Right: steer
- Space: brake
- C: switch camera
- Esc: open settings

On touch devices, use the on-screen arrows.

## Roadmap
1. Improve vehicle physics and suspension
2. Add mobile steering wheel / pedals and controller support
3. Add a larger streamed world with varied biomes
4. Add traffic AI and pedestrian-free driving zones
5. Add race events, jobs, currency and garages
6. Add car selection and upgrades
7. Profile and optimise on real low-, mid- and high-end devices

## Performance note
The FPS selector controls the render-loop cap. It cannot guarantee a selected frame rate; actual performance depends on device hardware, browser, thermals and scene complexity. Quality settings change pixel ratio and shadow rendering.

## Originality
All project code and simple placeholder vehicle/environment geometry are created for this project. Do not add third-party car logos, copyrighted vehicle designs, game assets, music or trademarks without appropriate permission.
