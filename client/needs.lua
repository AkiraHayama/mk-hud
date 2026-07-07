-- ═══════════════════════════════════════════════
-- Sono / Banho / Estresse
-- A HUD e' quem controla esses 3 needs (nao existem no core por padrao).
-- Fome/Sede continuam vindo do framework (metadata), em state.lua.
-- ═══════════════════════════════════════════════

local function clamp(value, min, max)
    if value < min then return min end
    if value > max then return max end
    return value
end

RegisterNetEvent('mk-hud:client:loadNeeds', function(saved)
    if not saved then return end
    Sleep = saved.sleep or Sleep
    Hygiene = saved.hygiene or Hygiene
    Stress = saved.stress or Stress
end)

local anyEnabled = Config.Needs.sleep.enabled or Config.Needs.hygiene.enabled or Config.Needs.stress.enabled

if anyEnabled then
    CreateThread(function()
        while true do
            Wait(Config.Needs.updateInterval)

            if Config.Needs.sleep.enabled then
                Sleep = clamp(Sleep - Config.Needs.sleep.decayPerTick, 0, 100)
            end
            if Config.Needs.hygiene.enabled then
                Hygiene = clamp(Hygiene - Config.Needs.hygiene.decayPerTick, 0, 100)
            end
            if Config.Needs.stress.enabled then
                Stress = clamp(Stress + Config.Needs.stress.decayPerTick, 0, 100)
            end

            TriggerServerEvent('mk-hud:server:saveNeeds', {
                sleep = Sleep,
                hygiene = Hygiene,
                stress = Stress,
            })
        end
    end)
end

-- ═══════════════════════════════════════════════
-- Exports para outros scripts alterarem os needs
-- (cama -> sono, chuveiro -> banho, terapia/drogas -> estresse, etc.)
-- ═══════════════════════════════════════════════

exports('SetSleep', function(value) Sleep = clamp(value, 0, 100) end)
exports('SetHygiene', function(value) Hygiene = clamp(value, 0, 100) end)
exports('SetStress', function(value) Stress = clamp(value, 0, 100) end)

exports('AddSleep', function(amount) Sleep = clamp(Sleep + amount, 0, 100) end)
exports('AddHygiene', function(amount) Hygiene = clamp(Hygiene + amount, 0, 100) end)
exports('AddStress', function(amount) Stress = clamp(Stress + amount, 0, 100) end)

exports('GetSleep', function() return Sleep end)
exports('GetHygiene', function() return Hygiene end)
exports('GetStress', function() return Stress end)

RegisterNetEvent('mk-hud:client:setSleep', function(value) Sleep = clamp(value, 0, 100) end)
RegisterNetEvent('mk-hud:client:setHygiene', function(value) Hygiene = clamp(value, 0, 100) end)
RegisterNetEvent('mk-hud:client:setStress', function(value) Stress = clamp(value, 0, 100) end)
