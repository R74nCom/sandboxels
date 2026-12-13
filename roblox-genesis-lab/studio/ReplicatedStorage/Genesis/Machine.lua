-- Instruction-budget scheduler for the early Genesis CPU core.
local Machine={}
Machine.__index=Machine
function Machine.new(cpu)
    return setmetatable({CPU=cpu,Running=false,Frame=0},Machine)
end
function Machine:PowerOn() self.CPU:Reset(); self.Running=true; self.Frame=0 end
function Machine:RunInstructions(count)
    if not self.Running then return 0 end
    return self.CPU:Run(count or 20000)
end
function Machine:RunFrame()
    if not self.Running then return 0 end
    local n=self:RunInstructions(20000)
    self.Frame=self.Frame+1
    return n
end
function Machine:Stop() self.Running=false end
return Machine
