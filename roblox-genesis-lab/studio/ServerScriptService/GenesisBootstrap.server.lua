-- Checks the initial Roblox Genesis emulator module layout.
local ReplicatedStorage=game:GetService("ReplicatedStorage")
local folder=ReplicatedStorage:FindFirstChild("Genesis")
if not folder then
    warn("[Genesis] Missing ReplicatedStorage.Genesis. Copy the Genesis modules into ReplicatedStorage.")
    return
end
local required={"Bus","M68K","Machine","Video"}
local missing={}
for _,name in ipairs(required) do
    if not folder:FindFirstChild(name) then table.insert(missing,name) end
end
if #missing>0 then
    warn("[Genesis] Missing modules: "..table.concat(missing,", "))
    return
end
print("[Genesis] Initial 68000 interpreter + ROM/RAM bus loaded. VDP, Z80, audio, interrupts, and full opcode support are not implemented.")
