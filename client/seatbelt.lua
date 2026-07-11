-- ═══════════════════════════════════════════════
-- Alarme sonoro de cinto de seguranca: apita (som nativo do jogo, 3D/
-- posicional) enquanto o motorista estiver com o motor ligado e sem
-- cinto. Nao apita em moto/bicicleta/barco/aeronave/trem (so' entra
-- aqui quem cai no tipo "car" de GetVehicleType, shared/config.lua).
--
-- O beep vive num statebag da ENTIDADE do veiculo (nao um evento
-- avulso) pra aproveitar o scope que o FiveM ja calcula sozinho pra
-- statebag de entidade: so' quem esta' perto o suficiente do veiculo
-- pra ter ele "em scope" (dentro OU fora dele) recebe a mudanca e toca
-- o beep - e' assim que quem esta' do lado de fora tambem ouve, sem
-- precisar de nenhum evento de servidor.
-- ═══════════════════════════════════════════════

local ALARM_KEY = 'mkhud_seatbeltAlarm'

CreateThread(function()
    local beepOn = false

    while true do
        Wait(1200)

        local ped = PlayerPedId()
        local vehicle = GetVehiclePedIsIn(ped, false)
        local isDriver = vehicle ~= 0 and GetPedInVehicleSeat(vehicle, -1) == ped

        local shouldAlarm = isDriver
            and GetVehicleType(vehicle) == 'car'
            and GetIsVehicleEngineRunning(vehicle)
            and not GetSeatbeltState()

        if shouldAlarm then
            beepOn = not beepOn
            Entity(vehicle).state:set(ALARM_KEY, beepOn, true)
        elseif beepOn then
            beepOn = false
            Entity(vehicle).state:set(ALARM_KEY, false, true)
        end
    end
end)

AddStateBagChangeHandler(ALARM_KEY, nil, function(bagName, _, value)
    if not value then return end

    local vehicle = GetEntityFromStateBagName(bagName)
    if vehicle == 0 or not DoesEntityExist(vehicle) then return end

    PlaySoundFromEntity(-1, 'Beep_Red', vehicle, 'DLC_HEIST_HACKING_SNAKE_SOUNDS', true, 0)
end)
