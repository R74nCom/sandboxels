-- Touch controls + keyboard input. Emits a shared input state for the emulator loop.
local Players = game:GetService("Players")
local UserInputService = game:GetService("UserInputService")

local player = Players.LocalPlayer
local gui = Instance.new("ScreenGui")
gui.Name = "GenesisTouchControls"
gui.ResetOnSpawn = false
gui.Parent = player:WaitForChild("PlayerGui")

local state = {Left=false, Right=false, Up=false, Down=false, A=false, B=false, C=false}
_G.GenesisInput = state

local function button(name, label, pos, size, key)
    local b = Instance.new("TextButton")
    b.Name = name
    b.Text = label
    b.TextScaled = true
    b.Font = Enum.Font.GothamBold
    b.TextColor3 = Color3.new(1,1,1)
    b.BackgroundColor3 = Color3.fromRGB(42,55,82)
    b.BackgroundTransparency = 0.12
    b.BorderSizePixel = 0
    b.Size = size
    b.Position = pos
    b.Parent = gui
    b.InputBegan:Connect(function(input)
        if input.UserInputType == Enum.UserInputType.Touch or input.UserInputType == Enum.UserInputType.MouseButton1 then state[key] = true end
    end)
    b.InputEnded:Connect(function(input)
        if input.UserInputType == Enum.UserInputType.Touch or input.UserInputType == Enum.UserInputType.MouseButton1 then state[key] = false end
    end)
end

button("Left","◀",UDim2.new(0.04,0,0.78,0),UDim2.fromOffset(64,64),"Left")
button("Right","▶",UDim2.new(0.20,0,0.78,0),UDim2.fromOffset(64,64),"Right")
button("Up","▲",UDim2.new(0.12,0,0.68,0),UDim2.fromOffset(64,64),"Up")
button("Down","▼",UDim2.new(0.12,0,0.88,0),UDim2.fromOffset(64,64),"Down")
button("A","A",UDim2.new(0.84,0,0.78,0),UDim2.fromOffset(66,66),"A")
button("B","B",UDim2.new(0.75,0,0.68,0),UDim2.fromOffset(66,66),"B")
button("C","C",UDim2.new(0.91,0,0.66,0),UDim2.fromOffset(66,66),"C")

local keyMap = {
    [Enum.KeyCode.Left]= "Left", [Enum.KeyCode.A]="Left",
    [Enum.KeyCode.Right]="Right", [Enum.KeyCode.D]="Right",
    [Enum.KeyCode.Up]="Up", [Enum.KeyCode.W]="Up",
    [Enum.KeyCode.Down]="Down", [Enum.KeyCode.S]="Down",
    [Enum.KeyCode.Z]="A", [Enum.KeyCode.X]="B", [Enum.KeyCode.C]="C",
}
UserInputService.InputBegan:Connect(function(input, processed)
    if processed then return end
    local key = keyMap[input.KeyCode]
    if key then state[key] = true end
end)
UserInputService.InputEnded:Connect(function(input)
    local key = keyMap[input.KeyCode]
    if key then state[key] = false end
end)
