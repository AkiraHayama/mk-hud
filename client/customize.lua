-- ═══════════════════════════════════════════════
-- Menu de customizacao (trocar design / mover elementos)
-- Persistencia local via KVP (por PC/licenca do jogador, como o
-- FiveM costuma guardar preferencia de HUD).
-- ═══════════════════════════════════════════════

MenuVisible = false

local function DefaultSettings()
    return {
        theme = Config.DefaultDesign,
        shape = Config.DefaultBadgeShape,
        positions = {},
        performanceMode = Config.DefaultPerformanceMode,
        ultrawide = Config.DefaultUltrawide,
        speedUnit = Config.Speedometer.unit,
        speedometerStyle = Config.DefaultSpeedometerStyle, -- circular/bar/digital/analog (so' pro carro/moto)
        colorblindMode = Config.DefaultColorblindMode,
        accentColor = false, -- false = usa a cor padrao do tema
        badgeColors = {}, -- por stat (health/armor/hunger/...): { border = '#hex', icon = '#hex' }, ausente = cor padrao do tema
        alwaysShowRadar = false,   -- true = radar aparece mesmo fora do carro e sem o relogio digital
        alwaysShowCompass = false, -- true = bussola aparece mesmo sem o item
        showPlayerId = false,      -- desativado nativamente - mostra o passaporte (CitizenID) no canto superior direito
        showMoney = false,         -- desativado nativamente - mostra carteira/banco no canto superior direito
        showClock = true,          -- mostra o relogio (hora do jogo) no canto superior direito
        showFpsPing = false,       -- mostra o contador de FPS/ping no canto superior direito
    }
end

local function GetSavedSettings()
    local raw = GetResourceKvpString('mc_hud_settings')
    if not raw then
        return DefaultSettings()
    end

    local ok, decoded = pcall(json.decode, raw)
    if not ok or not decoded then
        return DefaultSettings()
    end

    local defaults = DefaultSettings()
    for key, value in pairs(defaults) do
        if decoded[key] == nil then
            decoded[key] = value
        end
    end
    return decoded
end

-- Quais badges de need ficam visiveis - direto do Config, nao e' algo
-- que o player escolhe (so' liga de verdade quando o sistema de
-- dormir/tomar banho/etc. for implementado). Usado tanto no uiReady
-- quanto no resetSettings, pra "Restaurar padrao" nao reativar um badge
-- que o Config mantem desligado.
local function GetEnabledStats()
    return {
        sleep = Config.Needs.sleep.enabled,
        hygiene = Config.Needs.hygiene.enabled,
        stress = Config.Needs.stress.enabled,
    }
end

-- Aplica os valores salvos nas variaveis globais que o resto da HUD le
-- (client/state.lua, client/vehicle.lua)
local function ApplySettings(settings)
    HudUpdateInterval = Config.PerformanceModes[settings.performanceMode] or Config.PerformanceModes[Config.DefaultPerformanceMode]
    Ultrawide = settings.ultrawide and true or false
    SpeedUnit = settings.speedUnit or Config.Speedometer.unit
    AlwaysShowRadar = settings.alwaysShowRadar and true or false
    AlwaysShowCompass = settings.alwaysShowCompass and true or false
end

-- Debounce + delay no SetNuiFocus: e' um bug conhecido do proprio FiveM
-- o input que disparou o comando (ex: Enter no chat pra rodar /hudmenu)
-- ficar "preso" quando o foco do NUI e' pego no mesmissimo tick,
-- fazendo o comando/callback reexecutar sozinho e o menu abrir/fechar
-- em sequencia rapida. O Wait(0) da' um frame pro jogo soltar aquele
-- input antes da gente pegar o foco, e o cooldown protege contra
-- qualquer chamada duplicada que ainda passar disso.
local lastToggle = 0

function ToggleMenu(forceState)
    local now = GetGameTimer()
    if now - lastToggle < 300 then return end
    lastToggle = now

    if forceState == nil then
        MenuVisible = not MenuVisible
    else
        MenuVisible = forceState
    end

    local visible = MenuVisible
    SendNUIMessage({ action = 'toggleMenu', data = { visible = visible } })

    CreateThread(function()
        Wait(0)
        SetNuiFocus(visible, visible)
    end)
end

RegisterCommand(Config.Menu.command, function()
    ToggleMenu()
end, false)

if Config.Menu.keyBind then
    RegisterKeyMapping(Config.Menu.command, 'Abrir menu da HUD', 'keyboard', Config.Menu.keyBind)
end

-- ═══════════════════════════════════════════════
-- NUI Callbacks
-- ═══════════════════════════════════════════════

RegisterNUICallback('uiReady', function(_, cb)
    UiReady = true

    local settings = GetSavedSettings()
    ApplySettings(settings)
    settings.enabledStats = GetEnabledStats()

    cb(settings)
    RefreshPlayerData()
end)

RegisterNUICallback('closeMenu', function(_, cb)
    ToggleMenu(false)
    cb('ok')
end)

RegisterNUICallback('saveSettings', function(data, cb)
    if data then
        local defaults = DefaultSettings()
        local toSave = {
            theme = data.theme or defaults.theme,
            shape = data.shape or defaults.shape,
            positions = data.positions or {},
            performanceMode = data.performanceMode or defaults.performanceMode,
            ultrawide = data.ultrawide and true or false,
            speedUnit = data.speedUnit or defaults.speedUnit,
            speedometerStyle = data.speedometerStyle or defaults.speedometerStyle,
            colorblindMode = data.colorblindMode and true or false,
            accentColor = data.accentColor or false,
            badgeColors = data.badgeColors or {},
            alwaysShowRadar = data.alwaysShowRadar and true or false,
            alwaysShowCompass = data.alwaysShowCompass and true or false,
            showPlayerId = data.showPlayerId and true or false,
            showMoney = data.showMoney and true or false,
            showClock = data.showClock == nil or data.showClock,
            showFpsPing = data.showFpsPing and true or false,
        }
        SetResourceKvp('mc_hud_settings', json.encode(toSave))
        ApplySettings(toSave)
    end
    cb('ok')
end)

-- Radar/bussola "sempre visivel" mexem direto em natives do jogo (nao
-- e' so' CSS/preview como tema/cor/formato), entao aplicam na hora que
-- o player marca o toggle - sem precisar clicar em Salvar antes (Salvar
-- continua responsavel so' por persistir no KVP pra proxima sessao).
RegisterNUICallback('setMapToggles', function(data, cb)
    if data then
        AlwaysShowRadar = data.alwaysShowRadar and true or false
        AlwaysShowCompass = data.alwaysShowCompass and true or false
    end
    cb('ok')
end)

-- Unidade de velocidade tambem e' calculada no Lua (GetVehicleHudData
-- converte a velocidade crua pro km/h ou mph ali), entao precisa do
-- mesmo tratamento - sem isso o player troca o select mas so' via' o
-- velocimetro mudar de unidade depois de clicar em Salvar.
RegisterNUICallback('setSpeedUnit', function(data, cb)
    if data then
        SpeedUnit = data.speedUnit or Config.Speedometer.unit
    end
    cb('ok')
end)

RegisterNUICallback('resetSettings', function(_, cb)
    DeleteResourceKvp('mc_hud_settings')
    local defaults = DefaultSettings()
    ApplySettings(defaults)
    defaults.enabledStats = GetEnabledStats()
    cb(defaults)
end)
