# AxisLab 3D

[Launch the simulator](https://drunk13232.github.io/AxisLab3D/) · [Download offline](https://github.com/drunk13232/AxisLab3D/releases/latest/download/AxisLab3D-offline.zip) · [中文说明](README.md)

Explore a four-axis gantry, rotary dial and parallel gripper in a self-contained WebGL 2 page. The user interface is in Simplified Chinese. Open `docs/index.html` directly or use the hosted build. All geometry is generated in the browser. The offline page needs no server, account, SDK or hardware.

![Virtual training bench](media/overview.jpg)

- **自动** runs the eight-move reference cycle, a pick-and-place exercise or a four-part storage sequence. Scrub the timeline, single-step with the right arrow, or pause with Space.
- **手动** lets you move each axis, select a pocket and pick up or deposit a part. Use A/D for X, W/S for Y, Q/E for Z, J/L for R and G for the gripper.
- **示教** records up to 48 absolute poses. Include low poses with the jaws closing and opening to reproduce a transfer. Import [this example](examples/transfer.json) or export your own JSON.

Drag to orbit, right-drag to pan, scroll to zoom. F restores the default camera. Esc latches a simulated stop. Reset the scene with 0.

The virtual reference uses X1, Y2, Z3 and R6. X and Y move from zero to +10,000 then −10,000 pulses. Z and R use +5,000 then −5,000 pulses. Final negative targets are retained. The dial assignment, travel, scale, clearances and timing are illustrative. There is no hardware interface, safety validation or full collision model.

## Development

Use Node.js 22.14+ or 24. Run `npm ci`, `npm test`, then `npm run build`. The self-contained output goes to `docs/index.html`. Run `npm run test:browser` with Edge installed or set `CHROME_PATH` to a Chromium executable. Tests use an isolated browser and require no physical equipment.

[MIT License](LICENSE). The built page includes the Three.js MIT notice.
