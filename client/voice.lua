-- ═══════════════════════════════════════════════
-- Alcance de voz (pma-voice)
--
-- O pma-voice ja' tem o ciclo de alcance (tecla em voice_defaultCycle,
-- HOME neste servidor - server.cfg) com 3 niveis - Sussurro/Normal/
-- Grito. Aqui a gente so' insere um 4o nivel ("Medio")
-- no meio do ciclo e escuta toda troca de alcance (statebag proximity
-- do LocalPlayer, setado pelo proprio pma-voice) pra mostrar uma
-- notificacao colorida na HUD - ver Config.VoiceRange em
-- shared/config.lua pros nomes/cores/distancia usados.
-- ═══════════════════════════════════════════════

if not Config.VoiceRange.enabled then return end

CreateThread(function()
    while GetResourceState('pma-voice') ~= 'started' do
        Wait(500)
    end
    Wait(500) -- da' tempo do pma-voice terminar de registrar os 3 modos padrao dele

    -- addVoiceMode sempre poe' o novo nivel no FIM da lista - entao pra
    -- o ciclo seguir Sussurro -> Normal -> Medio -> Grito (em vez de
    -- Sussurro -> Normal -> Grito -> Medio), tira o Grito do fim,
    -- insere o Medio, e recoloca o Grito depois dele. normalDistance/
    -- shoutDistance replicam os valores padrao do proprio pma-voice
    -- (shared.lua) pros 2 modos de voice_useNativeAudio - o Medio fica
    -- sempre exatamente no meio dos dois, nunca maior que o Grito.
    local nativeAudio = GetConvar('voice_useNativeAudio', 'false') == 'true'
    local normalDistance = nativeAudio and 3.0 or 7.0
    local shoutDistance = nativeAudio and 6.0 or 15.0
    local mediumDistance = (normalDistance + shoutDistance) / 2

    if exports['pma-voice']:removeVoiceMode('Shouting') then
        exports['pma-voice']:addVoiceMode(mediumDistance, 'Medio')
        exports['pma-voice']:addVoiceMode(shoutDistance, 'Shouting')
    end
end)

local playerServerId = GetPlayerServerId(PlayerId())
local skippedInitial = false

AddStateBagChangeHandler('proximity', ('player:%s'):format(playerServerId), function(_, _, value)
    if not value or not value.index then return end

    -- as 4 bolinhas do canto superior direito (voice-range-dots em
    -- html/index.html) sempre refletem o nivel atual, mesmo nessa
    -- primeira chamada (registro tardio do handler)
    SendNUIMessage({ action = 'voiceRange', data = { index = value.index } })

    -- mas so' a partir da segunda chamada pra frente e' uma troca de
    -- verdade - a primeira e' so' o AddStateBagChangeHandler avisando o
    -- valor que ja' estava setado, nao precisa de toast pra isso
    if not skippedInitial then
        skippedInitial = true
        return
    end

    local label = Config.VoiceRange.labels[value.index]
    local color = Config.VoiceRange.colors[value.index]
    if not label then return end -- alcance customizado (override de outro resource) - nao notifica

    SendNUIMessage({
        action = 'notify',
        data = { message = ('Voz: %s'):format(label), color = color },
    })
end)
