-- ═══════════════════════════════════════════════
-- Persistencia de sono / banho / estresse na metadata do player
-- (fome/sede ja sao gerenciados pelo proprio QBX)
-- ═══════════════════════════════════════════════

local function GetPlayer(source)
    local ok, player = pcall(function()
        return exports.qbx_core:GetPlayer(source)
    end)

    if ok and player then return player end

    local ok2, player2 = pcall(function()
        local QBCore = exports['qb-core']:GetCoreObject()
        return QBCore.Functions.GetPlayer(source)
    end)

    if ok2 and player2 then return player2 end

    return nil
end

local function SendSavedNeeds(source)
    local player = GetPlayer(source)
    if not player then return end

    local metadata = player.PlayerData.metadata or {}

    TriggerClientEvent('mk-hud:client:loadNeeds', source, {
        sleep = metadata.mc_hud_sleep or Config.Needs.sleep.start,
        hygiene = metadata.mc_hud_hygiene or Config.Needs.hygiene.start,
        stress = metadata.mc_hud_stress or Config.Needs.stress.start,
    })
end

AddEventHandler('QBCore:Server:PlayerLoaded', function(player)
    if player and player.PlayerData then
        SendSavedNeeds(player.PlayerData.source)
    end
end)

AddEventHandler('qbx_core:server:playerLoaded', function(playerId)
    SendSavedNeeds(playerId)
end)

RegisterNetEvent('mk-hud:server:saveNeeds', function(needs)
    local source = source
    local player = GetPlayer(source)
    if not player or not needs then return end

    player.Functions.SetMetaData('mc_hud_sleep', needs.sleep)
    player.Functions.SetMetaData('mc_hud_hygiene', needs.hygiene)
    player.Functions.SetMetaData('mc_hud_stress', needs.stress)
end)

-- ═══════════════════════════════════════════════
-- Exports pra outros scripts alterarem os needs de um player especifico
-- ═══════════════════════════════════════════════

exports('SetPlayerSleep', function(source, value)
    TriggerClientEvent('mk-hud:client:setSleep', source, value)
end)

exports('SetPlayerHygiene', function(source, value)
    TriggerClientEvent('mk-hud:client:setHygiene', source, value)
end)

exports('SetPlayerStress', function(source, value)
    TriggerClientEvent('mk-hud:client:setStress', source, value)
end)

-- ═══════════════════════════════════════════════
-- Ping (contador no canto superior direito) - GetPlayerPing so' existe
-- do lado do servidor, entao manda pro client via statebag do player
-- (client/main.lua le de LocalPlayer.state.ping), igual o Config.Radio
-- ja' faz com a frequencia do radio.
-- ═══════════════════════════════════════════════

CreateThread(function()
    while true do
        Wait(2000)
        for _, playerId in ipairs(GetPlayers()) do
            Player(playerId).state:set('ping', GetPlayerPing(playerId), true)
        end
    end
end)
