-- ═══════════════════════════════════════════════
-- Utilidades
-- ═══════════════════════════════════════════════

function GetStreetNames()
    local ped = PlayerPedId()
    local coords = GetEntityCoords(ped)

    local streetHash, crossHash = GetStreetNameAtCoord(coords.x, coords.y, coords.z)
    local street = GetStreetNameFromHashKey(streetHash)
    local cross = GetStreetNameFromHashKey(crossHash)

    if cross and cross ~= '' then
        return street, cross
    end

    return street, ''
end

function GetCardinalDirection(heading)
    local directions = { 'N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO', 'N' }
    local index = math.floor((heading + 22.5) / 45.0) + 1
    return directions[index]
end

-- ═══════════════════════════════════════════════
-- Radar nativo
--
-- Decidimos NAO customizar a posicao/tamanho do minimapa (depois de 3
-- tentativas quebrando de formas diferentes) - o "reset pros valores de
-- fabrica" que existia aqui antes tambem chamava SetMinimapComponentPosition
-- com numeros fixos, so' que nao existe um valor de fabrica unico (varia
-- por resolucao/safezone do player), entao esse "reset" as vezes deixava
-- o minimap/minimap_mask/minimap_blur desalinhados entre si - e' isso que
-- pinta o radar inteiro de cinza (a mascara nao revela o mapa real por
-- baixo). So' o toggle do bigmap fica, pra forcar o jogo a redesenhar o
-- minimap do zero (corrige resto visual deixado por versoes antigas)
-- sem escrever nenhuma posicao customizada por cima.
-- ═══════════════════════════════════════════════

CreateThread(function()
    Wait(500)

    SetRadarBigmapEnabled(true, false)
    Wait(500)
    SetRadarBigmapEnabled(false, false)
end)

-- ═══════════════════════════════════════════════
-- A barra verde/azul de vida-colete que o jogo desenha nativamente
-- embaixo do minimapa - a HUD ja mostra vida/colete do jeito dela
-- (os circulos), entao essa barra nativa fica so' sobrando/atrapalhando.
-- Esse loop (que roda pra sempre, precisa ser todo frame) desliga ela.
-- ═══════════════════════════════════════════════

CreateThread(function()
    local minimap = RequestScaleformMovie('minimap')

    if not HasScaleformMovieLoaded(minimap) then
        RequestScaleformMovie(minimap)
        while not HasScaleformMovieLoaded(minimap) do
            Wait(1)
        end
    end

    while true do
        Wait(0)
        BeginScaleformMovieMethod(minimap, 'SETUP_HEALTH_ARMOUR')
        ScaleformMovieMethodAddParamInt(3)
        EndScaleformMovieMethod()
    end
end)

-- ═══════════════════════════════════════════════
-- Thread de rua (nao precisa rodar todo frame)
-- ═══════════════════════════════════════════════

CreateThread(function()
    while true do
        Street, Area = GetStreetNames()
        Wait(2000)
    end
end)

-- ═══════════════════════════════════════════════
-- Loop principal: monta o pacote e manda pra NUI
-- ═══════════════════════════════════════════════

local staminaFullSince = nil -- guarda desde quando ela ficou 100% pra dar o delay de 2s antes de sumir

CreateThread(function()
    while true do
        Wait(HudUpdateInterval)
        if not UiReady then goto continue end

        local ped = PlayerPedId()
        local playerId = PlayerId()
        local vehicle = GetVehiclePedIsIn(ped, false)
        local isInVehicle = vehicle ~= 0 and IsPedInAnyVehicle(ped, false)

        Health = math.max(GetEntityHealth(ped) - 100, 0)
        Armor = GetPedArmour(ped)
        -- GetPlayerSprintStaminaRemaining na pratica vem invertida (cresce
        -- enquanto corre, em vez de diminuir) - por isso o "100 - X" aqui,
        -- pra estamina comecar cheia e ir descendo enquanto corre de verdade.
        Stamina = 100 - GetPlayerSprintStaminaRemaining(playerId)

        -- mostra enquanto corre ou enquanto ainda nao recuperou 100%; quando
        -- enche e para de correr, espera 2s parado no 100% antes de sumir
        local sprinting = IsPedSprinting(ped)
        local staminaVisible

        if sprinting or Stamina < 100 then
            staminaFullSince = nil
            staminaVisible = true
        else
            if not staminaFullSince then staminaFullSince = GetGameTimer() end
            staminaVisible = (GetGameTimer() - staminaFullSince) < 2000
        end

        -- so' aparece quando o personagem "esta' estressado" de verdade
        -- (acima do limiar), igual a estamina so' aparecer correndo
        local stressVisible = Stress > Config.Needs.stress.visibleThreshold

        local radarVisible = isInVehicle or HasDigitalWatch or AlwaysShowRadar
        DisplayRadar(radarVisible)

        local compassVisible = HasCompass or AlwaysShowCompass
        local heading = 360.0 - GetGameplayCamRot(2).z

        local talking = NetworkIsPlayerTalking(playerId)
        local radioFreq = LocalPlayer.state[Config.Radio.stateBagKey]
        local radioTalking = LocalPlayer.state[Config.Radio.talkingStateBagKey] and true or false

        local vehicleData = nil
        if isInVehicle then
            vehicleData = GetVehicleHudData(vehicle)
        end

        local fps = math.floor(1.0 / GetFrameTime())
        local ping = LocalPlayer.state.ping or 0

        SendNUIMessage({
            action = 'updateHud',
            data = {
                health = Health,
                armor = Armor,
                hunger = Hunger,
                thirst = Thirst,
                sleep = Sleep,
                hygiene = Hygiene,
                stress = Stress,
                stressVisible = stressVisible,
                stamina = Stamina,
                staminaVisible = staminaVisible,

                radarVisible = radarVisible,
                street = Street,
                area = Area,

                compassVisible = compassVisible,
                heading = heading,
                direction = GetCardinalDirection(heading),

                isInVehicle = isInVehicle,
                vehicle = vehicleData,

                talking = talking,
                radioFreq = (radioFreq and radioFreq ~= 0 and radioFreq ~= '') and radioFreq or nil,
                radioTalking = radioTalking,

                cityName = Config.City.name,

                citizenId = CitizenId,
                fps = fps,
                ping = ping,
                cash = GetCash(),
                bank = GetBank(),
                gameTime = GetGameTime(),
            }
        })

        ::continue::
    end
end)

-- ═══════════════════════════════════════════════
-- Inicializacao
-- ═══════════════════════════════════════════════

function InitHud()
    RefreshPlayerData()
    SendNUIMessage({ action = 'showHud', data = { visible = true } })
end

AddEventHandler('onResourceStart', function(resourceName)
    if resourceName ~= GetCurrentResourceName() then return end
    Wait(1000)
    InitHud()
end)

RegisterNetEvent('QBCore:Client:OnPlayerLoaded', function()
    InitHud()
end)

RegisterNetEvent('qbx_core:client:onPlayerLoaded', function()
    InitHud()
end)
