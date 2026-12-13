-- Verifies the expected runtime module layout and reports emulator status.
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local folder = ReplicatedStorage:FindFirstChild("Genesis")
if not folder then
    warn("[Genesis] Missing ReplicatedStorage.Genesis folder. Copy the project modules into place.")
    return
end
for _, name in ipairs({"Bus", "Video"}) do
    if not folder:FindFirstChild(name) then
        warn("[Genesis] Missing module: " .. name)
    end
end
print("[Genesis] Roblox-native runtime scaffold loaded. CPU/VDP/audio cores are not implemented yet.")
