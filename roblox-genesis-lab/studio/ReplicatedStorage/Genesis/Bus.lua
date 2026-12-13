-- Genesis cartridge bus contract.
-- This module deliberately contains no bundled commercial ROM data.
local Bus = {}
Bus.__index = Bus

function Bus.new()
    return setmetatable({
        Cartridge = nil,
        CartridgeSize = 0,
        ReadByte = function() return 0 end,
        WriteByte = function() end,
    }, Bus)
end

function Bus:MountCartridge(byteReader, size)
    assert(type(byteReader) == "function", "byteReader must be a function")
    assert(type(size) == "number" and size > 0, "invalid cartridge size")
    self.Cartridge = byteReader
    self.CartridgeSize = size
end

function Bus:Read8(address)
    if not self.Cartridge or self.CartridgeSize == 0 then return 0 end
    address = address % self.CartridgeSize
    return self.Cartridge(address) or 0
end

function Bus:Read16(address)
    return bit32.bor(bit32.lshift(self:Read8(address), 8), self:Read8(address + 1))
end

function Bus:Read32(address)
    return bit32.bor(bit32.lshift(self:Read16(address), 16), self:Read16(address + 2))
end

return Bus
