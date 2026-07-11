-- ═══════════════════════════════════════════════
-- Estado global compartilhado entre os arquivos client
-- ═══════════════════════════════════════════════

UiReady = false
CitizenId = '' -- Passaporte do player (PlayerData.citizenid) - preenchido em RefreshPlayerData()

PlayerData = {}

Health = 100
Armor = 0
Hunger = 100
Thirst = 100
Sleep = Config.Needs.sleep.start
Hygiene = Config.Needs.hygiene.start
Stress = Config.Needs.stress.start
Stamina = 100

HasDigitalWatch = false
HasCompass = false

Street = ''
Area = ''

-- Configuraveis pelo player nas abas "Geral"/"Mapa" do menu
-- (client/customize.lua aplica os valores salvos e atualiza essas variaveis)
SpeedUnit = Config.Speedometer.unit
HudUpdateInterval = Config.PerformanceModes[Config.DefaultPerformanceMode]
Ultrawide = Config.DefaultUltrawide
AlwaysShowRadar = false   -- true = mostra o radar mesmo fora do carro e sem o relogio digital
AlwaysShowCompass = false -- true = mostra a bussola mesmo sem o item

-- ═══════════════════════════════════════════════
-- Ponte com o framework (QBX / qb-core compat layer)
-- ═══════════════════════════════════════════════

function GetPlayerData()
    local ok, data = pcall(function()
        return exports.qbx_core:GetPlayerData()
    end)

    if ok and data then
        return data
    end

    -- fallback pro shim de compatibilidade qb-core, caso o export acima nao exista
    local ok2, coreData = pcall(function()
        local QBCore = exports['qb-core']:GetCoreObject()
        return QBCore.Functions.GetPlayerData()
    end)

    if ok2 and coreData then
        return coreData
    end

    return {}
end

function RefreshPlayerData()
    PlayerData = GetPlayerData()

    if PlayerData and PlayerData.metadata then
        Hunger = PlayerData.metadata.hunger or Hunger
        Thirst = PlayerData.metadata.thirst or Thirst
    end

    if PlayerData and PlayerData.citizenid then
        CitizenId = PlayerData.citizenid
    end
end

-- Carteira/banco (qbx e qb-core guardam do mesmo jeito: PlayerData.money.cash/bank)
function GetCash()
    local ok, value = pcall(function() return PlayerData.money.cash end)
    return (ok and value) or 0
end

function GetBank()
    local ok, value = pcall(function() return PlayerData.money.bank end)
    return (ok and value) or 0
end

-- Hora do jogo (relogio do mundo, formato 24h "HH:MM") pro relogio no
-- canto superior direito
function GetGameTime()
    return string.format('%02d:%02d', GetClockHours(), GetClockMinutes())
end

-- Cinto de seguranca: quem cuida disso de verdade e' o qbx_seatbelt
-- (som, tecla, ejecao pelo para-brisa via SetFlyThroughWindscreenParams)
-- - ele guarda o estado em LocalPlayer.state.seatbelt. A HUD so' le esse
-- valor pra mostrar o icone; sem esse resource rodando, nao ha' como
-- saber se o player esta' de cinto, entao mostra sempre "sem cinto".
function GetSeatbeltState()
    local ok, external = pcall(function() return LocalPlayer.state.seatbelt end)
    return ok and external or false
end

RegisterNetEvent('QBCore:Player:SetPlayerData', function(data)
    PlayerData = data or PlayerData
    if PlayerData and PlayerData.metadata then
        Hunger = PlayerData.metadata.hunger or Hunger
        Thirst = PlayerData.metadata.thirst or Thirst
    end
    if PlayerData and PlayerData.citizenid then
        CitizenId = PlayerData.citizenid
    end
end)
