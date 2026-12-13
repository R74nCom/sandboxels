# Roblox Genesis Lab

A Roblox-native Sega Genesis / Mega Drive emulator research project for homebrew and otherwise authorized test ROMs. Rendering is GUI-only; no MeshParts or mesh APIs are used.

## Current implementation
- Browser ROM inspector: checks header, size, and checksum locally.
- Bus.lua: big-endian cartridge reads and 24-bit address handling.
- M68K.lua: initial Motorola 68000 interpreter subset (reset vectors, branches, MOVEQ, quick arithmetic, stack/control-flow instructions, and selected system instructions).
- Machine.lua: instruction-budget scheduler.
- Video.lua: basic GUI framebuffer output.
- GenesisControls.client.lua: keyboard and touch input.

## Compatibility status
This is an early emulator core, NOT a game-compatible Genesis emulator yet. The 68000 opcode set is incomplete; the Z80, VDP tile/sprite pipeline, PSG, YM2612, DMA, interrupts, controller I/O, and accurate timing remain unimplemented. Unsupported opcodes raise an error. Commercial games are not expected to boot.

Use homebrew or otherwise authorized ROMs. No commercial ROMs, game code, or game assets are included.

## Install
Copy studio/ into the matching Roblox services. Keep the Genesis folder in ReplicatedStorage and put GenesisBootstrap.server.lua in ServerScriptService.
