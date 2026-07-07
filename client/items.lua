-- ═══════════════════════════════════════════════
-- Checagem de itens (ox_inventory) que ligam elementos da HUD
--   relogio_digital -> libera o radar a pe
--   bussola         -> libera a bussola
-- ═══════════════════════════════════════════════

local function HasItem(itemName)
    if not itemName or itemName == '' then return false end

    local ok, count = pcall(function()
        return exports.ox_inventory:Search('count', itemName)
    end)

    if ok and count and count > 0 then
        return true
    end

    return false
end

CreateThread(function()
    while true do
        Wait(Config.ItemCheckInterval)

        HasDigitalWatch = HasItem(Config.Items.digitalWatch)
        HasCompass = HasItem(Config.Items.compass)
    end
end)
