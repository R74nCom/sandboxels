-- Genesis 24-bit bus with cartridge ROM window and 64 KiB work RAM.
-- Hardware registers/VDP/Z80 mapping are not implemented yet.
local Bus={}
Bus.__index=Bus
function Bus.new()
    return setmetatable({Cartridge=nil,CartridgeSize=0,RAM=table.create(65536,0)},Bus)
end
function Bus:MountCartridge(byteReader,size)
    assert(type(byteReader)=="function","byteReader must be a function")
    assert(type(size)=="number" and size>0,"invalid cartridge size")
    self.Cartridge=byteReader
    self.CartridgeSize=size
end
function Bus:Read8(address)
    address=bit32.band(address,0xFFFFFF)
    if address<0x400000 and self.Cartridge and self.CartridgeSize>0 then
        return bit32.band(self.Cartridge(address%self.CartridgeSize) or 0,255)
    end
    if address>=0xFF0000 then return self.RAM[address-0xFF0000+1] or 0 end
    return 0
end
function Bus:Write8(address,value)
    address=bit32.band(address,0xFFFFFF)
    if address>=0xFF0000 then self.RAM[address-0xFF0000+1]=bit32.band(value,255) end
end
function Bus:Read16(address)
    return self:Read8(address)*256+self:Read8(address+1)
end
function Bus:Read32(address)
    return self:Read16(address)*65536+self:Read16(address+2)
end
function Bus:Write16(address,value)
    self:Write8(address,bit32.band(bit32.rshift(value,8),255))
    self:Write8(address+1,bit32.band(value,255))
end
function Bus:Write32(address,value)
    self:Write16(address,bit32.band(bit32.rshift(value,16),65535))
    self:Write16(address+2,bit32.band(value,65535))
end
return Bus
