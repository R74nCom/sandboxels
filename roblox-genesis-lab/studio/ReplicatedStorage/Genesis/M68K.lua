-- Motorola 68000 interpreter: initial instruction subset for homebrew tests.
-- Not cycle-accurate and not yet compatible with commercial Genesis games.
local CPU = {}
CPU.__index = CPU
local function sx8(v) return v >= 128 and v - 256 or v end
local function sx16(v) return v >= 32768 and v - 65536 or v end
function CPU.new(bus)
    local self=setmetatable({Bus=bus,D=table.create(8,0),A=table.create(8,0),PC=0,SR=0x2700,Stopped=false,Cycles=0,Instructions=0},CPU)
    self:Reset()
    return self
end
function CPU:Read16(a) return self.Bus:Read16(bit32.band(a,0xFFFFFF)) end
function CPU:Read32(a) return self.Bus:Read32(bit32.band(a,0xFFFFFF)) end
function CPU:Write32(a,v) return self.Bus:Write32(bit32.band(a,0xFFFFFF),v) end
function CPU:Fetch16() local v=self:Read16(self.PC); self.PC=bit32.band(self.PC+2,0xFFFFFF); return v end
function CPU:Fetch32() return self:Fetch16()*65536+self:Fetch16() end
function CPU:Reset()
    for i=1,8 do self.D[i]=0; self.A[i]=0 end
    self.SR=0x2700; self.A[8]=self:Read32(0); self.PC=self:Read32(4)
    self.Stopped=false; self.Cycles=0; self.Instructions=0
end
function CPU:SetNZ(v,bits)
    local m=bits==8 and 255 or bits==16 and 65535 or 0xFFFFFFFF
    local sign=bits==8 and 128 or bits==16 and 32768 or 0x80000000
    v=bit32.band(v,m); self.SR=bit32.band(self.SR,bit32.bnot(0x0C))
    if v==0 then self.SR=bit32.bor(self.SR,4) end
    if bit32.band(v,sign)~=0 then self.SR=bit32.bor(self.SR,8) end
end
function CPU:Step()
    if self.Stopped then return 0 end
    local at=self.PC; local op=self:Fetch16(); local top=bit32.rshift(op,12); local cycles=4
    if op==0x4E71 then
    elseif op==0x4E72 then self.SR=self:Fetch16(); self.Stopped=true
    elseif op==0x4E75 then self.PC=self:Read32(self.A[8]); self.A[8]=self.A[8]+4; cycles=16
    elseif op==0x4E73 then self.SR=self:Read16(self.A[8]); self.PC=self:Read32(self.A[8]+2); self.A[8]=self.A[8]+6; cycles=20
    elseif top==7 then
        local r=bit32.band(bit32.rshift(op,9),7)+1
        self.D[r]=sx8(bit32.band(op,255)); self:SetNZ(self.D[r],32)
    elseif top==6 then
        local cond=bit32.band(bit32.rshift(op,8),15); local d=bit32.band(op,255)
        d=d==0 and sx16(self:Fetch16()) or sx8(d)
        local c=bit32.band(self.SR,1)~=0; local z=bit32.band(self.SR,4)~=0
        local n=bit32.band(self.SR,8)~=0; local v=bit32.band(self.SR,2)~=0
        local take=cond==0 or cond==1 or (cond==2 and not c and not z) or (cond==3 and (c or z)) or (cond==4 and not c) or (cond==5 and c) or (cond==6 and not z) or (cond==7 and z) or (cond==8 and not v) or (cond==9 and v) or (cond==10 and not n) or (cond==11 and n) or (cond==12 and n==v) or (cond==13 and n~=v) or (cond==14 and not z and n==v) or (cond==15 and (z or n~=v))
        if take then
            if cond==1 then self.A[8]=self.A[8]-4; self:Write32(self.A[8],self.PC) end
            self.PC=bit32.band(self.PC+d,0xFFFFFF); cycles=cond==1 and 18 or 10
        else cycles=8 end
    elseif top==5 and bit32.band(op,0x00C0)~=0x00C0 then
        local q=bit32.band(bit32.rshift(op,9),7); if q==0 then q=8 end
        local r=bit32.band(op,7)+1; local sub=bit32.band(op,0x0100)~=0
        local sz=bit32.band(bit32.rshift(op,6),3); local bits=sz==0 and 8 or sz==1 and 16 or 32
        local m=bits==8 and 255 or bits==16 and 65535 or 0xFFFFFFFF
        local old=self.D[r]; local val=sub and old-q or old+q
        self.D[r]=bit32.bor(bit32.band(old,bit32.bnot(m)),bit32.band(val,m)); self:SetNZ(val,bits)
    elseif top==4 and bit32.band(op,0xFFF8)==0x4E90 then
        local r=bit32.band(op,7)+1; self.A[8]=self.A[8]-4; self:Write32(self.A[8],self.PC); self.PC=self.A[r]; cycles=16
    elseif top==4 and bit32.band(op,0xFFF8)==0x4ED0 then self.PC=self.A[bit32.band(op,7)+1]; cycles=8
    elseif top==4 and bit32.band(op,0xFFF8)==0x4E50 then
        local r=bit32.band(op,7)+1; local d=sx16(self:Fetch16()); self.A[8]=self.A[8]-4; self:Write32(self.A[8],self.A[r]); self.A[r]=self.A[8]; self.A[8]=self.A[8]+d; cycles=16
    elseif top==4 and bit32.band(op,0xFFF8)==0x4E58 then
        local r=bit32.band(op,7)+1; self.A[8]=self.A[r]; self.A[r]=self:Read32(self.A[8]); self.A[8]=self.A[8]+4; cycles=12
    elseif (top==1 or top==2 or top==3) and bit32.band(bit32.rshift(op,3),7)==7 and bit32.band(op,7)==4 then
        local r=bit32.band(bit32.rshift(op,9),7)+1; local bits=top==1 and 8 or top==3 and 16 or 32
        local val=bits==32 and self:Fetch32() or self:Fetch16()
        local m=bits==8 and 255 or bits==16 and 65535 or 0xFFFFFFFF
        self.D[r]=bit32.band(val,m); self:SetNZ(val,bits); cycles=bits==32 and 12 or 8
    else
        error(string.format("Unsupported 68000 opcode %04X at %06X",op,at))
    end
    self.Cycles=self.Cycles+cycles; self.Instructions=self.Instructions+1
    return cycles
end
function CPU:Run(limit)
    local n=0; limit=limit or 1000
    while n<limit and not self.Stopped do self:Step(); n=n+1 end
    return n
end
return CPU
