# Roblox Genesis Lab

A Roblox-native 16-bit console-emulation experiment scaffold.

## Layout
- `tools/rom-inspector.html`: browser-side ROM header/size/checksum inspector. It does not copy ROM contents into source code.
- `studio/ReplicatedStorage/Genesis/Bus.lua`: memory-bus interface and cartridge metadata contract.
- `studio/ReplicatedStorage/Genesis/Video.lua`: Roblox GUI framebuffer renderer (no Mesh APIs).
- `studio/StarterPlayer/StarterPlayerScripts/GenesisControls.client.lua`: touch controls and keyboard input.
- `studio/ServerScriptService/GenesisBootstrap.server.lua`: initializes the project folders and status.

This is a starter architecture, not a completed 68000/Z80/VDP emulator. A complete compatible emulator requires CPU instruction execution, cartridge mapping, VDP modes/DMA/sprites, audio synthesis, and timing. Use homebrew or otherwise authorized test ROMs when developing the emulator.

## Install
Copy the contents of `studio/` into the matching Roblox services. Keep the `Genesis` folder in ReplicatedStorage.
