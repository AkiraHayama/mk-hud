-- ═══════════════════════════════════════════════
-- Dados do veiculo: velocidade, gasolina, saude do motor e nitro
--
-- Nitro: nao existe uma API nativa/padrao pra isso, entao a HUD
-- procura por um statebag na entidade do veiculo:
--   Entity(veiculo).state.nitroActive  (bool)
--   Entity(veiculo).state.nitroLevel   (0-100)
-- Qualquer script de nitro pode setar esses dois valores (ou usar os
-- exports abaixo) que a barra aparece sozinha. Sem nitro, a barra some.
-- ═══════════════════════════════════════════════

local testNitro = { active = false, level = 100 }

RegisterCommand('hudtestnitro', function()
    testNitro.active = not testNitro.active
    testNitro.level = 100
    print(('[mk-hud] Nitro de teste: %s'):format(testNitro.active and 'ligado' or 'desligado'))
end, false)

exports('SetNitro', function(active, level)
    testNitro.active = active and true or false
    testNitro.level = level or testNitro.level
end)

function GetNitroState(vehicle)
    local ok, active = pcall(function()
        return Entity(vehicle).state.nitroActive
    end)

    if ok and active then
        local _, level = pcall(function() return Entity(vehicle).state.nitroLevel end)
        return true, level or 100
    end

    if testNitro.active then
        return true, testNitro.level
    end

    return false, 0
end

-- Dados extra especificos de cada tipo de veiculo (bicicleta/barco/
-- aeronave) - o resto (carro/moto/trem) usa so' os campos padrao acima.
-- Cadencia/batimento da bike sao estimados pela velocidade (nao existe
-- sensor de pedal real no jogo); os demais vem direto de natives.
function GetVehicleTypeExtraData(vehicle, vehType, rawSpeedMs)
    if vehType == 'bicycle' then
        return {
            cadence = math.floor(rawSpeedMs * 20),
            heartRate = math.floor(72 + math.min(rawSpeedMs * 4, 120)),
        }
    end

    if vehType == 'boat' then
        local _, pitch = pcall(GetEntityPitch, vehicle)
        return { trim = pitch or 0 }
    end

    if vehType == 'aircraft' then
        local s, coords = pcall(GetEntityCoords, vehicle)
        local altitude = 0
        if s and coords then
            local found, groundZ = GetGroundZFor_3dCoord(coords.x, coords.y, coords.z, false)
            altitude = math.floor(coords.z - (found and groundZ or 0))
        end

        local _, pitch = pcall(GetEntityPitch, vehicle)
        local _, roll = pcall(GetEntityRoll, vehicle)
        local _, velocity = pcall(GetEntityVelocity, vehicle)

        return {
            altitude = altitude,
            pitch = pitch or 0,
            roll = roll or 0,
            verticalSpeed = velocity and math.floor(velocity.z * 60) or 0,
            isStalling = rawSpeedMs < 30.0, -- m/s - limiar simples de quase-parada no ar
        }
    end

    return {}
end

function GetVehicleHudData(vehicle)
    if not vehicle or vehicle == 0 or not DoesEntityExist(vehicle) then
        return nil
    end

    local unit = SpeedUnit or Config.Speedometer.unit
    local speedMultiplier = (unit == 'mph') and 2.236936 or 3.6
    local success, rawSpeed = pcall(GetEntitySpeed, vehicle)
    local rawSpeedMs = success and rawSpeed or 0
    local speed = rawSpeedMs * speedMultiplier

    local successFuel, fuel = pcall(GetVehicleFuelLevel, vehicle)
    if not successFuel then fuel = 100 end

    local successEngine, engineHealth = pcall(GetVehicleEngineHealth, vehicle)
    if not successEngine then engineHealth = 1000 end

    local nitroActive, nitroLevel = GetNitroState(vehicle)
    local vehType = GetVehicleType(vehicle)

    -- pros 4 estilos de velocimetro (circular/barra/digital/analogico) -
    -- marcha, motor ligado, porta trancada e farol alto, iguais nos 4
    local okGear, gear = pcall(GetVehicleCurrentGear, vehicle)
    local okEngine, engineRunning = pcall(GetIsVehicleEngineRunning, vehicle)
    local okLock, lockStatus = pcall(GetVehicleDoorLockStatus, vehicle)
    local okLights, _, _, highbeamOn = pcall(GetVehicleLightsState, vehicle)

    local data = {
        type = vehType,
        speed = math.ceil(speed),
        unit = unit,
        fuel = math.floor(fuel),
        engine = math.floor((engineHealth / 1000) * 100),
        nitroActive = nitroActive,
        nitroLevel = math.floor(nitroLevel),
        indicatorLeft = VehicleControlState and VehicleControlState.indicatorLeft or false,
        indicatorRight = VehicleControlState and VehicleControlState.indicatorRight or false,
        hazard = VehicleControlState and VehicleControlState.hazard or false,
        cruise = CruiseControl and CruiseControl.enabled or false,
        seatbelt = GetSeatbeltState(),
        gear = okGear and gear or 0,
        engineRunning = okEngine and engineRunning or false,
        locked = okLock and lockStatus == 2 or false,
        highbeam = okLights and highbeamOn or false,
    }

    for key, value in pairs(GetVehicleTypeExtraData(vehicle, vehType, rawSpeedMs)) do
        data[key] = value
    end

    return data
end
