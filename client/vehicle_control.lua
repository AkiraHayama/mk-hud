-- ═══════════════════════════════════════════════
-- Controle de veiculo: painel (trava/vidros/farois/motor), pisca/alerta,
-- cruise control e cinto de seguranca.
-- ═══════════════════════════════════════════════

VehicleControlVisible = false
VehicleControlState = {
    indicatorLeft = false,
    indicatorRight = false,
    hazard = false,
    headlights = false,
    windows = {},
}

local function GetDriverVehicle()
    local ped = PlayerPedId()
    local vehicle = GetVehiclePedIsIn(ped, false)
    if vehicle == 0 or not DoesEntityExist(vehicle) then return nil end
    if GetPedInVehicleSeat(vehicle, -1) ~= ped then return nil end
    return vehicle
end

function GetVehicleControlData()
    local vehicle = GetDriverVehicle()
    if not vehicle then return nil end

    local maxSeats = GetVehicleMaxNumberOfPassengers(vehicle) + 1

    return {
        engineRunning = GetIsVehicleEngineRunning(vehicle),
        locked = GetVehicleDoorLockStatus(vehicle) == 2,
        headlights = VehicleControlState.headlights,
        indicatorLeft = VehicleControlState.indicatorLeft,
        indicatorRight = VehicleControlState.indicatorRight,
        hazard = VehicleControlState.hazard,
        cruise = CruiseControl.enabled,
        maxSeats = maxSeats,
        windows = VehicleControlState.windows,
    }
end

function ToggleVehicleControl(forceState)
    local vehicle = GetDriverVehicle()

    if forceState == nil then
        VehicleControlVisible = not VehicleControlVisible
    else
        VehicleControlVisible = forceState
    end

    if VehicleControlVisible and not vehicle then
        VehicleControlVisible = false
        return
    end

    SendNUIMessage({ action = 'toggleVehicleControl', data = { visible = VehicleControlVisible, vehicle = GetVehicleControlData() } })
    SetNuiFocus(VehicleControlVisible, VehicleControlVisible)
end

RegisterCommand(Config.VehicleControl.command, function()
    ToggleVehicleControl()
end, false)

if Config.VehicleControl.keyBind then
    RegisterKeyMapping(Config.VehicleControl.command, 'Abrir controle do veiculo', 'keyboard', Config.VehicleControl.keyBind)
end

RegisterNUICallback('closeVehicleControl', function(_, cb)
    ToggleVehicleControl(false)
    cb('ok')
end)

RegisterNUICallback('vehicleAction', function(data, cb)
    local vehicle = GetDriverVehicle()
    if not vehicle then return cb({ success = false }) end

    local action = data.action
    local index = tonumber(data.index) or 0

    if action == 'engine' then
        local running = GetIsVehicleEngineRunning(vehicle)
        SetVehicleEngineOn(vehicle, not running, false, true)
        cb({ success = true, state = not running })
    elseif action == 'lock' then
        local locked = GetVehicleDoorLockStatus(vehicle) == 2
        SetVehicleDoorsLocked(vehicle, locked and 1 or 2)
        cb({ success = true, state = not locked })
    elseif action == 'headlights' then
        VehicleControlState.headlights = not VehicleControlState.headlights
        SetVehicleLights(vehicle, VehicleControlState.headlights and 2 or 1)
        cb({ success = true, state = VehicleControlState.headlights })
    elseif action == 'window' then
        local key = tostring(index)
        local isDown = VehicleControlState.windows[key] or false
        if isDown then
            RollUpWindow(vehicle, index)
        else
            RollDownWindow(vehicle, index)
        end
        VehicleControlState.windows[key] = not isDown
        cb({ success = true, state = VehicleControlState.windows[key] })
    else
        cb({ success = false })
    end
end)

RegisterNUICallback('getVehicleControlState', function(_, cb)
    cb(GetVehicleControlData() or {})
end)

-- ═══════════════════════════════════════════════
-- Pisca / alerta
-- ═══════════════════════════════════════════════

local function RegisterVehicleKeybind(name, callback)
    local cfg = Config.VehicleKeybinds[name]
    if not cfg then return end

    RegisterCommand(cfg.command, function()
        local vehicle = GetDriverVehicle()
        if not vehicle then return end
        callback(vehicle)
    end, false)

    if cfg.keyBind then
        RegisterKeyMapping(cfg.command, 'Veiculo: ' .. name, 'keyboard', cfg.keyBind)
    end
end

RegisterVehicleKeybind('indicatorLeft', function(vehicle)
    VehicleControlState.indicatorLeft = not VehicleControlState.indicatorLeft
    VehicleControlState.indicatorRight = false
    VehicleControlState.hazard = false
    SetVehicleIndicatorLights(vehicle, 1, VehicleControlState.indicatorLeft)
    SetVehicleIndicatorLights(vehicle, 0, false)
end)

RegisterVehicleKeybind('indicatorRight', function(vehicle)
    VehicleControlState.indicatorRight = not VehicleControlState.indicatorRight
    VehicleControlState.indicatorLeft = false
    VehicleControlState.hazard = false
    SetVehicleIndicatorLights(vehicle, 0, VehicleControlState.indicatorRight)
    SetVehicleIndicatorLights(vehicle, 1, false)
end)

RegisterVehicleKeybind('hazard', function(vehicle)
    VehicleControlState.hazard = not VehicleControlState.hazard
    VehicleControlState.indicatorLeft = false
    VehicleControlState.indicatorRight = false
    SetVehicleIndicatorLights(vehicle, 0, VehicleControlState.hazard)
    SetVehicleIndicatorLights(vehicle, 1, VehicleControlState.hazard)
end)

-- ═══════════════════════════════════════════════
-- Cruise control
-- Mantem a velocidade atual segurando o acelerador sozinho. Desativa
-- se o player frear, mudar de banco, sair do carro ou a velocidade
-- cair demais.
-- ═══════════════════════════════════════════════

CruiseControl = { enabled = false, vehicle = nil, targetSpeedMs = 0 }

function CruiseControl.Reset()
    CruiseControl.enabled = false
    CruiseControl.vehicle = nil
    CruiseControl.targetSpeedMs = 0
end

function ToggleCruiseControl()
    if not Config.CruiseControl.enabled then return false end

    if CruiseControl.enabled then
        CruiseControl.Reset()
        return false
    end

    local vehicle = GetDriverVehicle()
    if not vehicle then return false end

    local speedKmh = GetEntitySpeed(vehicle) * 3.6
    if speedKmh < Config.CruiseControl.minSpeedKmh then return false end

    CruiseControl.enabled = true
    CruiseControl.vehicle = vehicle
    CruiseControl.targetSpeedMs = GetEntitySpeed(vehicle)

    CreateThread(function()
        while CruiseControl.enabled do
            Wait(0)

            local ped = PlayerPedId()
            local vehicle = GetVehiclePedIsIn(ped, false)

            if vehicle == 0 or vehicle ~= CruiseControl.vehicle or GetPedInVehicleSeat(vehicle, -1) ~= ped then
                CruiseControl.Reset()
                break
            end

            if IsControlPressed(0, 72) then -- freio/re
                CruiseControl.Reset()
                break
            end

            local currentSpeed = GetEntitySpeed(vehicle)
            if currentSpeed < CruiseControl.targetSpeedMs - 0.3 then
                SetControlNormal(0, 71, 0.7) -- segura acelerador
            end
        end
    end)

    return true
end

RegisterVehicleKeybind('cruiseControl', function()
    ToggleCruiseControl()
end)

-- ═══════════════════════════════════════════════
-- Cinto de seguranca
-- O qbx_seatbelt (se estiver rodando) ja' cuida de tudo isso sozinho -
-- tecla, som e ejecao de verdade pelo para-brisa (SetFlyThroughWindscreenParams).
-- A HUD so' LE o estado dele (client/state.lua > GetSeatbeltState),
-- sem duplicar nenhuma logica de toggle/ejecao aqui.
-- ═══════════════════════════════════════════════
