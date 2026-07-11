Config = {}

-- ═══════════════════════════════════════════════
-- Framework / Inventory
-- ═══════════════════════════════════════════════

Config.Framework = 'qbx'        -- 'qbx'
Config.Inventory = 'ox_inventory' -- 'ox_inventory'

-- Itens que ligam/desligam elementos da HUD
Config.Items = {
    digitalWatch = 'relogio_digital', -- item que libera o RADAR (a pe)
    compass = 'bussola',              -- item que libera a BUSSOLA
}

-- Intervalo (ms) em que a HUD confere se o player ainda tem os itens acima
Config.ItemCheckInterval = 1500

-- ═══════════════════════════════════════════════
-- Menu / Keybinds
-- ═══════════════════════════════════════════════

Config.Menu = {
    command = 'hudmenu',
    keyBind = false, -- so' o comando /hudmenu abre o menu (sem atalho de tecla)
}

-- ═══════════════════════════════════════════════
-- Needs (fome / sede / sono / banho / estresse)
-- Controlados pela propria HUD, decaindo com o tempo.
-- Outros scripts (cama, chuveiro, comida, terapia etc.) podem alterar
-- os valores via exports ou events, veja o README.md
-- ═══════════════════════════════════════════════

Config.Needs = {
    updateInterval = 60000, -- a cada quanto tempo (ms) os needs decaem um "tick"

    -- "enabled = false" so desliga o badge na HUD e para o decay/save no
    -- servidor. Os exports continuam funcionando normalmente se quiser
    -- religar depois (so' voltar enabled pra true).
    sleep   = { enabled = false, start = 100, decayPerTick = 0.5 },  -- sono (precisa de um script de cama pra fazer sentido - fica desligado)
    hygiene = { enabled = false, start = 100, decayPerTick = 0.6 },  -- banho (precisa de um script de chuveiro pra fazer sentido - fica desligado)
    -- visibleThreshold: o badge de estresse so' aparece na HUD quando o
    -- valor passa desse numero (igual a estamina so' aparece correndo) -
    -- abaixo disso o personagem "nao esta' estressado", fica escondido.
    stress  = { enabled = true, start = 0, decayPerTick = 0.4, visibleThreshold = 20 },  -- estresse (sobe com o tempo, ao inves de descer) - nao depende de nenhum script externo, decai sozinho
}

-- ═══════════════════════════════════════════════
-- Radio / Voz
-- Sem addon de voz com canais, a HUD escuta o statebag abaixo.
-- Qualquer script de radio pode fazer:
--   LocalPlayer.state:set('radioChannel', '101.5', true)
-- que a frequencia aparece sozinha. Se ficar nil/false/0, some da tela.
--
-- talkingStateBagKey: mesma ideia, mas pra transmissao no radio (fica
-- laranja igual o microfone fica verde quando fala perto de alguem):
--   LocalPlayer.state:set('radioTalking', true, true)  -- comecou a falar no radio
--   LocalPlayer.state:set('radioTalking', false, true) -- parou
-- ═══════════════════════════════════════════════

Config.Radio = {
    stateBagKey = 'radioChannel',
    talkingStateBagKey = 'radioTalking',
}

-- ═══════════════════════════════════════════════
-- Alcance de voz (integra com o pma-voice)
-- Insere um 4o nivel ("Medio") no ciclo de tecla do pma-voice (tecla em
-- voice_defaultCycle, HOME por padrao neste servidor - server.cfg),
-- entre Normal e Grito, e a HUD mostra uma notificacao colorida toda
-- vez que o alcance muda (client/voice.lua). A distancia do "Medio" e'
-- calculada em cima do Normal/Grito de verdade (client/voice.lua le o
-- convar voice_useNativeAudio pra saber qual par usar) - nao e' fixa
-- aqui, pra nunca acabar maior que o Grito se esse convar mudar.
-- ═══════════════════════════════════════════════
Config.VoiceRange = {
    enabled = true,
    labels = { 'Baixo', 'Normal', 'Medio', 'Alto' }, -- mesma ordem do ciclo (Sussurro/Normal/Medio/Grito)
    colors = { '#9a9aa3', '#5be48a', '#ffa94d', '#ff5b5b' }, -- cinza / verde / laranja / vermelho - mesmas cores das 4 bolinhas em html/style.css (.voice-range-dot)
}

-- ═══════════════════════════════════════════════
-- Cidade / Logo
-- ═══════════════════════════════════════════════

Config.City = {
    name = 'CIDADE',
    logo = 'images/logo.svg', -- troque o arquivo mantendo o mesmo nome
}

-- ═══════════════════════════════════════════════
-- Velocimetro
-- ═══════════════════════════════════════════════

Config.Speedometer = {
    unit = 'kmh', -- 'kmh' ou 'mph' (pode ser trocado pelo player na aba Geral do menu)
    maxKmh = 240, -- velocidade que enche 100% do anel/barra/ponteiro (so' pro carro/moto - bike/barco/aeronave nao usam isso)
}

-- 4 designs pro velocimetro de carro/moto (escolhido pelo player na aba
-- Veiculo do menu) - Circular (anel + numero + marcha), Retangular
-- (barra que enche), Digital (so' o numero) e Analogico (ponteiro
-- girando sobre um arco com marcacoes). Os 4 mostram os mesmos 4 icones
-- de status (motor ligado/desligado, cinto, farol alto, porta trancada).
Config.SpeedometerStyles = { 'circular', 'bar', 'digital', 'analog' }
Config.DefaultSpeedometerStyle = 'circular'

-- Detecta o tipo do veiculo (carro/moto, bicicleta, barco, aeronave,
-- trem) pra mostrar dados diferentes no velocimetro de cada um - so'
-- funciona client-side (usa natives de entidade), nao chame do server.
-- Mesmo mapeamento de classe usado pela prism-hudv2 (referencia visual
-- pro recurso de velocimetro por tipo, mas o design aqui e' proprio).
function GetVehicleType(vehicle)
    if not vehicle or vehicle == 0 or not DoesEntityExist(vehicle) then return 'car' end

    local ok, vehClass = pcall(GetVehicleClass, vehicle)
    if not ok then return 'car' end

    if vehClass == 8 then return 'bike' end       -- motos
    if vehClass == 13 then return 'bicycle' end   -- bicicletas
    if vehClass == 14 then return 'boat' end
    if vehClass == 15 or vehClass == 16 then return 'aircraft' end -- helicoptero/aviao
    if vehClass == 21 then return 'train' end

    return 'car' -- demais classes (0-7, 9-12, 17-20)
end

-- ═══════════════════════════════════════════════
-- Controle de veiculo (painel + atalhos)
-- ═══════════════════════════════════════════════

Config.VehicleControl = {
    command = 'vehiclecontrol',
    keyBind = 'F3', -- abre/fecha o painel de controle do veiculo (motor/trava/farois/vidros)
}

Config.VehicleKeybinds = {
    indicatorLeft  = { command = 'hud_indicator_left',  keyBind = 'LEFT' },
    indicatorRight = { command = 'hud_indicator_right',  keyBind = 'RIGHT' },
    hazard         = { command = 'hud_hazard',           keyBind = 'DOWN' },
    cruiseControl  = { command = 'hud_cruise',           keyBind = 'CAPITAL' },
}

-- Cinto de seguranca: nao tem config proprio aqui - a HUD so' MOSTRA o
-- icone lendo o estado do qbx_seatbelt (client/state.lua > GetSeatbeltState).
-- Toggle, som e ejecao de verdade sao todos responsabilidade do
-- qbx_seatbelt (ou do resource equivalente do seu framework).

Config.CruiseControl = {
    enabled = true,
    minSpeedKmh = 20, -- velocidade minima pra poder ativar
}

-- ═══════════════════════════════════════════════
-- Designs disponiveis no seletor da HUD
-- ═══════════════════════════════════════════════

Config.Designs = { 'classic', 'minimal', 'neon', 'retro', 'tatico' }
Config.DefaultDesign = 'classic'

-- Formato dos badges de status (vida/colete/fome/sede/etc) - independente
-- do design/cor acima, escolhido separado no menu
Config.BadgeShapes = { 'circle', 'square', 'prism', 'diamond' } -- triangular removido (o clip-path dele bugava o icone no CEF do FiveM)
Config.DefaultBadgeShape = 'circle'

-- Modo daltonico - troca as cores dos badges/barras (vida/colete/fome/
-- sede/sono/higiene/estresse/estamina/combustivel/nitro) por uma paleta
-- com hues bem distintos entre si mesmo pra quem tem deuteranopia/
-- protanopia/tritanopia (paleta categorica validada, ver html/themes.css).
-- So' as cores mudam - o icone de cada badge continua o mesmo, entao a
-- identificacao nunca depende so' da cor.
Config.DefaultColorblindMode = false

-- ═══════════════════════════════════════════════
-- Aba "Geral" do menu - performance e unidades
-- ═══════════════════════════════════════════════

-- intervalo (ms) do loop principal da HUD - o player escolhe o modo,
-- isso so' define pra quantos ms cada modo equivale
Config.PerformanceModes = {
    normal = 100,
    balanced = 250,
    eco = 500,
}
Config.DefaultPerformanceMode = 'balanced'
Config.DefaultUltrawide = false
