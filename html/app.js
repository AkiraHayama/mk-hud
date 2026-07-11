(() => {
  'use strict';

  const RESOURCE = 'mk-hud';
  const IS_NUI = window.location.protocol.startsWith('http');

  // ═══════════════════════════════════════════════
  // Formato dos badges de status - injetado aqui (em vez de um
  // shapes.css separado) porque um arquivo novo pode nao chegar a ser
  // baixado pelo cliente so' com "restart" do resource (o FiveM as
  // vezes so' sincroniza arquivo novo numa reconexao completa). Como
  // esse app.js ja e' o arquivo que sabidamente atualiza certinho, as
  // regras via aqui juntas garantem que sempre chegam.
  // ═══════════════════════════════════════════════

  // Cada bloco reseta TODAS as propriedades usadas (tamanho/display/
  // alinhamento/margem), sem depender do que o formato anterior deixou,
  // pra trocar de formato nunca "vazar" estilo de um formato pro outro.
  // Badges maiores que antes, e o icone sempre centralizado (nenhum
  // formato empurra o icone pra um canto).
  //
  // Triangulo: em vez de uma ponta fina (onde nao cabe um icone
  // centralizado sem cortar), o topo e' levemente cortado (vira um
  // "triangulo com a ponta arredondada/reta") - ainda le como
  // triangular, mas sobra espaco suficiente pro icone ficar no meio
  // de verdade, que era o que estava errado antes.
  //
  // Diagonal: removi o "encolher" que eu tinha colocado pra nao
  // sobrepor o vizinho (isso que provavelmente empurrava o icone) -
  // agora e' so' um quadrado normal girado 45 (icone centralizado
  // igual ao quadrado, garantido), e quem abre espaco pra diagonal nao
  // esbarrar no vizinho e' um gap maior entre os badges nesse formato.
  const SHAPE_STYLES = `
    html[data-shape="circle"] .stat-circle {
      width: 42px; height: 42px; border-radius: 50%; clip-path: none; transform: none;
      padding: 3px; display: grid; place-items: center;
    }
    html[data-shape="circle"] .stat-circle-inner {
      width: 100%; height: 100%; border-radius: 50%; clip-path: none;
    }

    html[data-shape="square"] .stat-circle {
      width: 42px; height: 42px; border-radius: 8px; clip-path: none; transform: none;
      padding: 3px; display: grid; place-items: center;
    }
    html[data-shape="square"] .stat-circle-inner {
      width: 100%; height: 100%; border-radius: 5px; clip-path: none;
    }

    html[data-shape="prism"] .stat-circle {
      width: 46px; height: 46px; border-radius: 0; clip-path: polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%); transform: none;
      padding: 0; display: grid; place-items: center;
    }
    html[data-shape="prism"] .stat-circle-inner {
      width: 100%; height: 100%; border-radius: 0; clip-path: polygon(31% 13%, 69% 13%, 88% 50%, 69% 87%, 31% 87%, 12% 50%);
    }

    html[data-shape="diamond"] .stat-circle {
      width: 42px; height: 42px; border-radius: 6px; clip-path: none; transform: rotate(45deg);
      padding: 3px; display: grid; place-items: center;
    }
    html[data-shape="diamond"] .stat-circle-inner {
      width: 100%; height: 100%; border-radius: 4px; clip-path: none;
    }
    /* o icone agora e' filho direto de .stat-circle (que esta' girado
       45deg pro losango), entao precisa desgirar ele tambem, senao fica
       na diagonal junto. So' o rotate - o grid ja centraliza sozinho,
       sem precisar de translate. */
    html[data-shape="diamond"] .stat-circle .stat-icon { transform: rotate(-45deg); }
    /* diamond ocupa mais espaco na diagonal - gap maior evita ele encostar no vizinho */
    html[data-shape="diamond"] #panel-status { gap: 22px; }
  `;

  function injectShapeStyles() {
    const styleEl = document.createElement('style');
    styleEl.id = 'mk-hud-shape-styles';
    styleEl.textContent = SHAPE_STYLES;
    document.head.appendChild(styleEl);
  }

  // "status" e "topright" nao entram mais aqui: cada badge de vida/fome/
  // sede/etc. e cada widget do canto superior direito (voz/radio/
  // relogio/id/dinheiro) se move individualmente (veja BADGE_STATS/
  // TOPRIGHT_WIDGET_IDS + makeBadgeDraggable/makeTopRightDraggable), em
  // vez do grupo inteiro andar junto.
  const DRAGGABLE_IDS = ['location', 'compass', 'speedo', 'logo'];

  // Badges da aba de status (usado pra montar a aba "Badges" do menu e
  // aplicar a cor de borda/icone escolhida em cada um, independente)
  const BADGE_STATS = [
    { id: 'health', label: 'Vida', icon: 'icon-heart' },
    { id: 'armor', label: 'Colete', icon: 'icon-shield' },
    { id: 'hunger', label: 'Fome', icon: 'icon-food' },
    { id: 'thirst', label: 'Sede', icon: 'icon-water' },
    { id: 'sleep', label: 'Sono', icon: 'icon-moon' },
    { id: 'hygiene', label: 'Higiene', icon: 'icon-shower' },
    { id: 'stress', label: 'Estresse', icon: 'icon-stress' },
    { id: 'stamina', label: 'Estamina', icon: 'icon-run' },
  ];

  // Widgets dentro de #panel-topright (voz, radio, relogio, ID, dinheiro, fps/ping)
  const TOPRIGHT_WIDGET_IDS = ['voice-widget', 'radio-row', 'clock-row', 'player-id-row', 'money-row', 'fps-ping-row'];

  const state = {
    theme: 'classic',
    shape: 'circle',
    positions: {},
    performanceMode: 'balanced',
    ultrawide: false,
    speedUnit: 'kmh',
    speedometerStyle: 'circular',
    colorblindMode: false,
    accentColor: false,
    badgeColors: {},
    alwaysShowRadar: false,
    alwaysShowCompass: false,
    showPlayerId: false,
    showMoney: false,
    showClock: true,
    showFpsPing: false,
  };

  function defaultSettings() {
    return {
      theme: 'classic', shape: 'circle', positions: {},
      performanceMode: 'balanced', ultrawide: false, speedUnit: 'kmh',
      speedometerStyle: 'circular',
      colorblindMode: false,
      accentColor: false, badgeColors: {},
      alwaysShowRadar: false, alwaysShowCompass: false,
      showPlayerId: false, showMoney: false, showClock: true, showFpsPing: false,
    };
  }

  // Modo Cinema so' vale pra sessao atual (nao entra no state salvo/
  // exportado) - senao a HUD podia sumir sozinha na proxima sessao sem
  // o player lembrar que deixou ligado.
  let cinematicMode = false;

  let editMode = false;
  let snapshotBeforeEdit = null;
  let dragging = null;

  // ═══════════════════════════════════════════════
  // Comunicacao com o client Lua (com fallback pra testar num navegador comum)
  // ═══════════════════════════════════════════════

  function post(name, data) {
    if (IS_NUI) {
      return fetch(`https://${RESOURCE}/${name}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify(data || {}),
      }).then((r) => r.json()).catch(() => null);
    }
    return Promise.resolve(mockPost(name, data));
  }

  // Mock local so' usado quando o arquivo e' aberto direto num navegador (fora do FiveM), pra testar visual/drag
  function mockPost(name, data) {
    if (name === 'uiReady') {
      const raw = localStorage.getItem('mk_hud_debug_settings');
      startMockFeed();
      return raw ? JSON.parse(raw) : defaultSettings();
    }
    if (name === 'saveSettings') {
      localStorage.setItem('mk_hud_debug_settings', JSON.stringify(data));
      return 'ok';
    }
    if (name === 'resetSettings') {
      localStorage.removeItem('mk_hud_debug_settings');
      return defaultSettings();
    }
    return 'ok';
  }

  // Cicla pelos tipos de veiculo (a cada ~8s) so' no modo de teste fora
  // do NUI, pra dar pra conferir os 5 designs do velocimetro (carro/moto,
  // bicicleta, barco, aeronave, trem) sem precisar entrar em cada
  // veiculo de verdade no jogo.
  const MOCK_VEHICLE_TYPES = ['car', 'bike', 'bicycle', 'boat', 'aircraft', 'train'];

  function startMockFeed() {
    let t = 0;
    setInterval(() => {
      t += 0.05;
      const wave = (Math.sin(t) + 1) / 2;
      const sprinting = wave > 0.5;
      // alterna a cada ~4s pra dar pra ver o slide do painel de status
      // (radar-shift) entrando/saindo de carro no modo de teste
      const inVehicle = Math.floor(t / 4) % 2 === 0;
      const vehType = MOCK_VEHICLE_TYPES[Math.floor(t / 8) % MOCK_VEHICLE_TYPES.length];
      renderHud({
        health: 100, armor: Math.round(wave * 100), hunger: 60, thirst: 40,
        sleep: 70, hygiene: 55, stress: Math.round(wave * 100), stressVisible: wave > 0.2,
        stamina: sprinting ? Math.round((1 - wave) * 200) : 100, staminaVisible: sprinting,
        radarVisible: inVehicle, street: 'Rua de Teste', area: 'Bairro Exemplo',
        compassVisible: true, heading: (t * 30) % 360, direction: 'N',
        isInVehicle: inVehicle, vehicle: {
          type: vehType,
          speed: Math.round(wave * 180), unit: 'kmh', fuel: 65, engine: 90, nitroActive: wave > 0.5, nitroLevel: Math.round(wave * 100),
          indicatorLeft: wave > 0.5, indicatorRight: wave <= 0.5, hazard: false, cruise: sprinting, seatbelt: true,
          gear: Math.min(6, Math.max(1, Math.round(wave * 6))), engineRunning: true, locked: wave < 0.5, highbeam: wave > 0.7,
          cadence: Math.round(wave * 120), heartRate: Math.round(72 + wave * 60),
          trim: Math.round((wave - 0.5) * 60),
          altitude: Math.round(wave * 500), verticalSpeed: Math.round((wave - 0.5) * 1000),
          pitch: Math.round((wave - 0.5) * 20), roll: Math.round((wave - 0.5) * 40), isStalling: wave < 0.15,
        },
        talking: wave > 0.6, radioFreq: '104.3', radioTalking: wave < 0.3,
        cityName: 'CIDADE TESTE',
        citizenId: 'ABC12345', fps: 60, ping: 15, cash: 1250, bank: 48300, gameTime: '14:32',
      });
    }, 200);
  }

  function applyEnabledStats(enabledStats) {
    const stats = enabledStats || {};
    ['sleep', 'hygiene', 'stress'].forEach((name) => {
      const el = document.querySelector(`.stat-circle[data-stat="${name}"]`);
      if (el) el.style.display = stats[name] === false ? 'none' : '';
    });
  }

  // ═══════════════════════════════════════════════
  // Render dos dados vindos do client Lua
  // ═══════════════════════════════════════════════

  function formatMoney(value) {
    return `R$ ${Math.round(value || 0).toLocaleString('pt-BR')}`;
  }

  function setFill(name, value) {
    const el = document.querySelector(`[data-fill="${name}"]`);
    if (el) el.style.width = `${Math.max(0, Math.min(100, value))}%`;
  }

  function setStatCircle(name, value) {
    const el = document.querySelector(`.stat-circle[data-stat="${name}"]`);
    if (el) el.style.setProperty('--pct', Math.max(0, Math.min(100, value)));
  }

  // ═══════════════════════════════════════════════
  // Interpolacao dos valores numericos entre pacotes do Lua
  //
  // O Lua so' manda um pacote novo a cada `HudUpdateInterval` (100ms no
  // modo Normal, 250ms Balanceado, 500ms Eco - shared/config.lua). Sem
  // isso, cada barra/numero "pula" direto pro valor novo nesse ritmo,
  // o que fica bem visivel (e feio) no modo Eco. Em vez de aplicar
  // `data.X` direto no DOM, a gente guarda de onde veio (smoothFrom) e
  // pra onde vai (smoothTo) a cada pacote, e uma unica rAF (~toda tela
  // que o navegador desenha, 60fps+) desenha os valores interpolados
  // quadro a quadro - a "media" de cada quadro entre os dois pacotes -
  // com a duracao da transicao acompanhando o intervalo real
  // configurado, entao ela sempre termina bem na hora que os dados
  // novos chegam (sem sobrepor nem parar antes).
  // ═══════════════════════════════════════════════

  const PERFORMANCE_INTERVALS = { normal: 100, balanced: 250, eco: 500 };
  const NUMERIC_KEYS = ['health', 'armor', 'hunger', 'thirst', 'sleep', 'hygiene', 'stress', 'stamina'];
  const VEHICLE_NUMERIC_KEYS = ['speed', 'fuel', 'engine', 'nitroLevel', 'cadence', 'heartRate', 'trim', 'altitude', 'verticalSpeed', 'pitch', 'roll'];

  let lastData = null;
  let smoothFrom = null;
  let smoothTo = null;
  let smoothStart = 0;
  let smoothDuration = 250;

  function lerp(a, b, t) { return a + (b - a) * t; }

  // Velocidade que enche 100% do anel/barra/ponteiro dos 4 estilos de
  // velocimetro de carro/moto - mesmo valor de Config.Speedometer.maxKmh
  // (constante do jogo, nao e' algo que o player escolhe, entao nao
  // precisa vir pelo uiReady), convertido pra mph quando for o caso.
  const SPEEDO_MAX_KMH = 240;
  function speedoMaxFor(unit) {
    return unit === 'mph' ? Math.round(SPEEDO_MAX_KMH * 0.621371) : SPEEDO_MAX_KMH;
  }

  function formatGear(gear) {
    return !gear ? 'N' : String(gear);
  }

  // Bussola e' circular - interpolar 350deg -> 10deg "direto" (na conta
  // ingenua) giraria quase uma volta inteira pro lado errado. Isso pega
  // sempre o caminho mais curto (-180 a 180).
  function lerpAngle(a, b, t) {
    const delta = ((b - a + 540) % 360) - 180;
    return a + delta * t;
  }

  function extractNumeric(data) {
    const n = {};
    NUMERIC_KEYS.forEach((k) => { n[k] = data[k] || 0; });
    n.heading = data.heading || 0;
    if (data.vehicle) {
      n.vehicle = {};
      VEHICLE_NUMERIC_KEYS.forEach((k) => { n.vehicle[k] = data.vehicle[k] || 0; });
    }
    return n;
  }

  function lerpSnapshot(from, to, t) {
    const n = {};
    NUMERIC_KEYS.forEach((k) => { n[k] = lerp((from && from[k]) || 0, to[k] || 0, t); });
    n.heading = lerpAngle((from && from.heading) || 0, to.heading || 0, t);
    if (to.vehicle) {
      n.vehicle = {};
      VEHICLE_NUMERIC_KEYS.forEach((k) => {
        n.vehicle[k] = lerp((from && from.vehicle && from.vehicle[k]) || 0, to.vehicle[k] || 0, t);
      });
    }
    return n;
  }

  // Aplica um quadro interpolado no DOM - so' os elementos NUMERICOS.
  // Visibilidade/texto/booleanos ficam em renderHud(), aplicados na
  // hora (nao tem "media" que faca sentido pra um bool).
  function applyNumeric(n) {
    if (!lastData) return;

    setStatCircle('health', n.health);
    setStatCircle('armor', n.armor);
    setStatCircle('hunger', n.hunger);
    setStatCircle('thirst', n.thirst);
    setStatCircle('sleep', n.sleep);
    setStatCircle('hygiene', n.hygiene);
    setStatCircle('stress', n.stress);
    setStatCircle('stamina', n.stamina);

    if (lastData.compassVisible) updateCompass(n.heading);

    if (lastData.isInVehicle && n.vehicle) {
      const vehType = (lastData.vehicle && lastData.vehicle.type) || 'car';
      const isCarBike = vehType === 'car' || vehType === 'bike';
      const speedVal = Math.round(n.vehicle.speed);

      if (isCarBike) {
        const unit = (lastData.vehicle && lastData.vehicle.unit) || 'kmh';
        const pct = Math.max(0, Math.min(100, (n.vehicle.speed / speedoMaxFor(unit)) * 100));

        document.getElementById('speedo-ring').style.setProperty('--pct', pct);
        document.getElementById('speedo-ring-value').textContent = speedVal;
        document.getElementById('speedo-bar-fill').style.width = `${pct}%`;
        document.getElementById('speedo-bar-value').textContent = speedVal;
        document.getElementById('speedo-digital-value').textContent = speedVal;
        document.getElementById('speedo-analog-needle').style.transform = `translate(-50%, -100%) rotate(${-120 + (pct / 100) * 240}deg)`;
      } else {
        document.getElementById('speedo-value').textContent = speedVal;
      }

      setFill('fuel', n.vehicle.fuel);
      setFill('engine', n.vehicle.engine);

      if (isCarBike && lastData.vehicle.nitroActive) setFill('nitro', n.vehicle.nitroLevel);

      if (vehType === 'bicycle') {
        document.getElementById('cadence-value').textContent = Math.round(n.vehicle.cadence);
        document.getElementById('heartrate-value').textContent = Math.round(n.vehicle.heartRate);
      }

      if (vehType === 'boat') {
        setTrim(n.vehicle.trim);
      }

      if (vehType === 'aircraft') {
        document.getElementById('altitude-value').textContent = Math.round(n.vehicle.altitude);
        document.getElementById('vspeed-value').textContent = Math.round(n.vehicle.verticalSpeed);
        updateHorizon(n.vehicle.pitch, n.vehicle.roll);
      }
    }
  }

  function smoothTick() {
    if (smoothTo) {
      const t = smoothFrom ? Math.min(1, (performance.now() - smoothStart) / smoothDuration) : 1;
      applyNumeric(smoothFrom ? lerpSnapshot(smoothFrom, smoothTo, t) : smoothTo);
    }
    requestAnimationFrame(smoothTick);
  }
  requestAnimationFrame(smoothTick);

  function renderHud(data) {
    // display:'' (em vez de 'block') deixa o CSS (display:grid do formato
    // atual) decidir - assim nao trava o badge num display errado
    //
    // "editMode ||" em todos os 3: colete/estamina/estresse so' aparecem
    // de verdade quando fazem sentido (colete > 0, correndo, estressado)
    // - mas isso impede posicionar eles no editor se nao estiverem
    // ativos naquele momento (ex: nao da' pra arrastar a estamina se
    // nao tiver rodando bem na hora). Durante o modo de edicao, forca
    // mostrar os 3 independente do estado real, pra sempre dar pra
    // arrastar; volta ao normal assim que sair do modo de edicao.
    document.getElementById('stat-armor').style.display = (editMode || data.armor > 0) ? '' : 'none';

    const staminaEl = document.querySelector('.stat-circle[data-stat="stamina"]');
    if (staminaEl) staminaEl.style.display = (editMode || data.staminaVisible) ? '' : 'none';

    const stressEl = document.querySelector('.stat-circle[data-stat="stress"]');
    if (stressEl) stressEl.style.display = (editMode || data.stressVisible) ? '' : 'none';

    const radarPanel = document.getElementById('panel-location');
    radarPanel.classList.toggle('hidden', !data.radarVisible);
    document.getElementById('location-street').textContent = data.street || '--';
    document.getElementById('location-area').textContent = data.area || '';

    // desliza o painel de status pro lado do radar quando ele aparece
    // (carro ou relogio digital), e volta quando some
    document.getElementById('panel-status').classList.toggle('radar-shift', !!data.radarVisible);

    document.getElementById('panel-compass').classList.toggle('hidden', !data.compassVisible);

    const talking = !!data.talking;
    document.getElementById('voice-mic-box').classList.toggle('talking', talking);
    document.getElementById('voice-mic').classList.toggle('talking', talking);

    const waveShape = [4, 7, 10, 7, 4];
    document.querySelectorAll('.voice-bars span').forEach((bar, i) => {
      bar.classList.toggle('active', talking);
      bar.style.height = talking ? `${waveShape[i] + Math.round(Math.random() * 4)}px` : `${waveShape[i]}px`;
    });

    document.getElementById('voice-level-fill').style.width = talking ? `${70 + Math.round(Math.random() * 30)}%` : '0%';

    const radioRow = document.getElementById('radio-row');
    const hasRadio = data.radioFreq !== undefined && data.radioFreq !== null && data.radioFreq !== '' && data.radioFreq !== false;
    radioRow.classList.toggle('hidden', !hasRadio);
    if (hasRadio) document.getElementById('radio-freq').textContent = `${data.radioFreq} Hz`;
    document.getElementById('radio-box').classList.toggle('talking', !!data.radioTalking);

    if (data.citizenId !== undefined) document.getElementById('player-id-value').textContent = `Passaporte: ${data.citizenId || '--'}`;
    if (data.cash !== undefined) document.getElementById('money-cash-value').textContent = formatMoney(data.cash);
    if (data.bank !== undefined) document.getElementById('money-bank-value').textContent = formatMoney(data.bank);
    if (data.gameTime !== undefined) document.getElementById('clock-value').textContent = data.gameTime;
    if (data.fps !== undefined) document.getElementById('fps-value').textContent = Math.round(data.fps);
    if (data.ping !== undefined) document.getElementById('ping-value').textContent = Math.round(data.ping);

    const speedoPanel = document.getElementById('panel-speedo');
    speedoPanel.classList.toggle('hidden', !data.isInVehicle);
    if (data.isInVehicle && data.vehicle) {
      const v = data.vehicle;
      const vehType = v.type || 'car';
      const isCarBike = vehType === 'car' || vehType === 'bike';
      const unitLabel = v.unit === 'mph' ? 'mph' : 'km/h';

      document.querySelectorAll('.speedo-unit').forEach((el) => { el.textContent = unitLabel; });
      document.getElementById('speedo-main').classList.toggle('hidden', isCarBike);
      document.getElementById('speedo-carbike').classList.toggle('hidden', !isCarBike);
      updateVehicleTypeGroups(vehType);

      const nitroRow = document.getElementById('speedo-nitro');
      nitroRow.classList.toggle('hidden', !isCarBike || !v.nitroActive);

      if (isCarBike) {
        document.getElementById('ind-left').classList.toggle('active', !!v.indicatorLeft);
        document.getElementById('ind-right').classList.toggle('active', !!v.indicatorRight);
        document.getElementById('ind-hazard').classList.toggle('active', !!v.hazard);
        document.getElementById('ind-cruise').classList.toggle('active', !!v.cruise);

        const gearText = formatGear(v.gear);
        document.getElementById('speedo-ring-gear').textContent = gearText;
        document.getElementById('speedo-bar-gear').textContent = gearText;
        document.getElementById('speedo-digital-gear').textContent = gearText;
        document.getElementById('speedo-analog-gear').textContent = gearText;

        document.getElementById('status-engine').classList.toggle('active', !!v.engineRunning);
        document.getElementById('status-seatbelt').classList.toggle('active', !!v.seatbelt);
        document.getElementById('status-highbeam').classList.toggle('active', !!v.highbeam);
        document.getElementById('status-lock').classList.toggle('active', !!v.locked);

        buildSpeedoAnalogTicks(v.unit);
      }

      if (vehType === 'aircraft') {
        document.getElementById('stall-warning').classList.toggle('hidden', !v.isStalling);
      }
    }

    // marca de onde a transicao dos numeros deve comecar (o quadro
    // interpolado atual, nao o alvo antigo - senao da' um salto toda
    // vez que chega pacote) e pra onde ela vai, e deixa o smoothTick
    // (rAF) cuidar do resto ate' o proximo pacote chegar
    const now = performance.now();
    smoothFrom = smoothTo ? lerpSnapshot(smoothFrom, smoothTo, smoothFrom ? Math.min(1, (now - smoothStart) / smoothDuration) : 1) : null;
    smoothTo = extractNumeric(data);
    smoothStart = now;
    smoothDuration = PERFORMANCE_INTERVALS[state.performanceMode] || 250;
    lastData = data;
  }

  // ═══════════════════════════════════════════════
  // Velocimetro por tipo de veiculo - mostra so' os widgets relevantes
  // pra cada tipo (bicicleta/barco/aeronave tem dados proprios; nitro
  // e indicadores/cruise/cinto so' fazem sentido pra carro/moto). Veja
  // GetVehicleType em shared/config.lua.
  // ═══════════════════════════════════════════════

  const CARBIKE_GROUP_IDS = ['speedo-fuel', 'speedo-engine', 'speedo-nitro', 'speedo-indicators'];
  const BOAT_GROUP_IDS = ['speedo-fuel', 'speedo-trim'];
  const BICYCLE_GROUP_IDS = ['speedo-cadence', 'speedo-heartrate'];
  const AIRCRAFT_GROUP_IDS = ['speedo-altitude', 'speedo-vspeed', 'horizon-widget'];

  const VEHICLE_TYPE_GROUPS = {
    car: CARBIKE_GROUP_IDS,
    bike: CARBIKE_GROUP_IDS,
    boat: BOAT_GROUP_IDS,
    bicycle: BICYCLE_GROUP_IDS,
    aircraft: AIRCRAFT_GROUP_IDS,
    train: [],
  };

  // "speedo-nitro" e "stall-warning" tem uma condicao extra alem do
  // tipo (nitro ligado / estol ativo), aplicada separadamente em
  // renderHud() - aqui so' cuidamos de mostrar/esconder por tipo.
  const ALL_VEHICLE_TYPE_IDS = [
    'speedo-fuel', 'speedo-engine', 'speedo-indicators', 'speedo-trim',
    'speedo-cadence', 'speedo-heartrate', 'speedo-altitude', 'speedo-vspeed', 'horizon-widget',
  ];

  function updateVehicleTypeGroups(type) {
    const visibleIds = VEHICLE_TYPE_GROUPS[type] || CARBIKE_GROUP_IDS;
    ALL_VEHICLE_TYPE_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle('hidden', !visibleIds.includes(id));
    });
  }

  // Marcacoes numeradas do estilo analogico - 5 marcas de 0 a
  // speedoMaxFor(unit), espalhadas no mesmo arco de -120 a 120 graus que
  // o ponteiro (0deg = topo do mostrador). Posicionadas com seno/cosseno
  // (em vez de rotate+translate encadeado) direto em %, dentro do
  // mostrador de tamanho fixo - so' reconstroi quando a unidade muda.
  let analogTicksUnit = null;
  function buildSpeedoAnalogTicks(unit) {
    const resolvedUnit = unit === 'mph' ? 'mph' : 'kmh';
    if (analogTicksUnit === resolvedUnit) return;
    analogTicksUnit = resolvedUnit;

    const wrap = document.getElementById('speedo-analog-ticks');
    if (!wrap) return;
    wrap.innerHTML = '';

    const max = speedoMaxFor(resolvedUnit);
    const steps = 5;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < steps; i++) {
      const frac = i / (steps - 1);
      const angleRad = ((-120 + frac * 240) * Math.PI) / 180;
      const label = document.createElement('span');
      label.className = 'speedo-analog-tick-label';
      label.style.left = `${50 + 38 * Math.sin(angleRad)}%`;
      label.style.top = `${50 - 38 * Math.cos(angleRad)}%`;
      label.textContent = Math.round(max * frac);
      frag.appendChild(label);
    }
    wrap.appendChild(frag);
  }

  function setTrim(pitch) {
    const el = document.getElementById('trim-fill');
    if (!el) return;
    const clamped = Math.max(-30, Math.min(30, pitch));
    el.style.width = `${((clamped + 30) / 60) * 100}%`;
  }

  function updateHorizon(pitch, roll) {
    const bar = document.getElementById('horizon-bar');
    if (!bar) return;
    const pitchOffsetPx = Math.max(-14, Math.min(14, pitch));
    bar.style.transform = `translateY(${pitchOffsetPx}px) rotate(${-roll}deg)`;
  }

  // ═══════════════════════════════════════════════
  // Bussola - fita horizontal continua
  // ═══════════════════════════════════════════════

  // Nome cardeal a cada 45deg, numero do grau nos demais multiplos de
  // 15deg entre eles - visual de referencia: fita transparente com
  // tracinho + rotulo, flutuando sobre o jogo (sem caixa de fundo).
  const CARDINAL_NAMES = { 0: 'N', 45: 'NE', 90: 'L', 135: 'SE', 180: 'S', 225: 'SO', 270: 'O', 315: 'NO' };
  const COMPASS_TICK_STEP = 15;
  const PX_PER_DEG = 4;

  function buildCompassTape() {
    const tape = document.getElementById('compass-tape');
    const frag = document.createDocumentFragment();
    // duas voltas pra nao mostrar buraco perto de 0/360
    for (let loop = -360; loop <= 720; loop += 360) {
      for (let deg = 0; deg < 360; deg += COMPASS_TICK_STEP) {
        const isCardinal = deg % 45 === 0;
        const tick = document.createElement('div');
        tick.className = isCardinal ? 'compass-tick cardinal' : 'compass-tick';
        tick.style.left = `${(loop + deg) * PX_PER_DEG}px`;
        tick.innerHTML = `<span class="compass-tick-mark"></span><span class="compass-tick-label">${isCardinal ? CARDINAL_NAMES[deg] : `${deg}°`}</span>`;
        frag.appendChild(tick);
      }
    }
    tape.appendChild(frag);
  }

  function updateCompass(heading) {
    const tape = document.getElementById('compass-tape');
    tape.style.transform = `translateX(${-heading * PX_PER_DEG}px)`;

    const readout = document.getElementById('compass-heading-readout');
    if (readout) readout.textContent = `${Math.round(heading) % 360}°`;
  }

  // ═══════════════════════════════════════════════
  // Arrastar paineis (edit mode)
  //
  // Suporta selecao multipla tipo area de trabalho do Windows:
  // Ctrl+clique (ou Cmd no Mac) num elemento liga/desliga ele na
  // selecao (fica com contorno azul); segurar e arrastar QUALQUER item
  // que ja' esteja selecionado move o grupo inteiro junto, mantendo a
  // posicao relativa entre eles. Clicar num item que NAO esta'
  // selecionado (sem Ctrl) limpa a selecao e arrasta so' ele, como
  // antes.
  // ═══════════════════════════════════════════════

  const selectedKeys = new Set();
  const draggableRegistry = new Map(); // key -> elemento, pra buscar os outros membros do grupo na hora de arrastar

  function setSelected(key, el, on) {
    if (on) {
      selectedKeys.add(key);
      el.classList.add('selected');
    } else {
      selectedKeys.delete(key);
      el.classList.remove('selected');
    }
    refreshResizeControl();
  }

  function clearSelection() {
    selectedKeys.forEach((key) => {
      const el = draggableRegistry.get(key);
      if (el) el.classList.remove('selected');
    });
    selectedKeys.clear();
    refreshResizeControl();
  }

  // Mostra a barra de "Tamanho" so' quando tem pelo menos 1 elemento
  // selecionado - o slider reflete a escala do primeiro selecionado (se
  // for mais de um com escalas diferentes, so' serve de ponto de partida:
  // mexer nele aplica o mesmo valor pra todos os selecionados).
  function refreshResizeControl() {
    const wrap = document.getElementById('resize-control');
    if (!wrap) return;

    if (selectedKeys.size === 0) {
      wrap.classList.add('hidden');
      return;
    }

    wrap.classList.remove('hidden');
    const firstKey = selectedKeys.values().next().value;
    const pos = state.positions[firstKey];
    const pct = (pos && pos.scale) ? Math.round(pos.scale * 100) : 100;

    const slider = document.getElementById('opt-element-scale');
    const label = document.getElementById('element-scale-value');
    if (slider) slider.value = pct;
    if (label) label.textContent = `${pct}%`;
  }

  // Nucleo generico de posicao/drag, usado tanto pelos paineis (chave =
  // id do painel) quanto por cada badge de status e cada widget do
  // canto superior direito individualmente (chave = "badge-<stat>" /
  // "topright-<id>") - so' muda qual elemento e' alvo.
  function applyPositionEl(el, key) {
    if (!el) return;
    const pos = state.positions[key];
    if (pos && pos.left !== undefined && pos.top !== undefined) {
      el.style.left = `${pos.left}%`;
      el.style.top = `${pos.top}%`;
      el.style.right = 'auto';
      el.style.bottom = 'auto';
      el.classList.add('custom-pos');
    } else {
      el.style.left = '';
      el.style.top = '';
      el.style.right = '';
      el.style.bottom = '';
      el.classList.remove('custom-pos');
    }

    // "zoom" em vez de "transform: scale" - ver comentario de
    // #resize-control em style.css sobre o bug do CEF com transform+posicao.
    el.style.zoom = (pos && pos.scale) ? pos.scale : '';
  }

  function applyPosition(id) {
    applyPositionEl(document.getElementById(`panel-${id}`), id);
  }

  function applyBadgePosition(statId) {
    applyPositionEl(document.querySelector(`.stat-circle[data-stat="${statId}"]`), `badge-${statId}`);
  }

  function applyTopRightPosition(id) {
    applyPositionEl(document.getElementById(id), `topright-${id}`);
  }

  function applyAllPositions() {
    DRAGGABLE_IDS.forEach(applyPosition);
    BADGE_STATS.forEach((b) => applyBadgePosition(b.id));
    TOPRIGHT_WIDGET_IDS.forEach(applyTopRightPosition);
  }

  function makeDraggableEl(el, key) {
    if (!el) return;
    el.classList.add('draggable-target');
    draggableRegistry.set(key, el);

    el.addEventListener('pointerdown', (e) => {
      if (!editMode) return;
      e.preventDefault();

      // Ctrl/Cmd+clique so' liga/desliga a selecao, nao inicia arrasto
      if (e.ctrlKey || e.metaKey) {
        setSelected(key, el, !selectedKeys.has(key));
        return;
      }

      const rect = el.getBoundingClientRect();

      if (selectedKeys.has(key) && selectedKeys.size > 1) {
        // arrasta todo o grupo selecionado junto, preservando a posicao
        // relativa entre os membros (delta aplicado igual pra todos)
        const members = [];
        selectedKeys.forEach((memberKey) => {
          const memberEl = draggableRegistry.get(memberKey);
          if (!memberEl) return;
          const memberRect = memberEl.getBoundingClientRect();
          members.push({ key: memberKey, el: memberEl, startLeft: memberRect.left, startTop: memberRect.top, w: memberRect.width, h: memberRect.height });
          memberEl.classList.add('dragging');
        });
        dragging = { el, group: members, startX: e.clientX, startY: e.clientY };
      } else {
        clearSelection();
        // clique simples tambem seleciona o item (sem precisar de Ctrl) -
        // assim ele continua com o contorno azul depois de soltar o
        // arrasto, e da' pra usar a barra de "Tamanho" na hora
        setSelected(key, el, true);
        dragging = {
          id: key,
          el,
          group: null,
          offsetX: e.clientX - rect.left,
          offsetY: e.clientY - rect.top,
          w: rect.width,
          h: rect.height,
        };
        el.classList.add('dragging');
      }

      el.setPointerCapture(e.pointerId);
    });

    el.addEventListener('pointermove', (e) => {
      if (!dragging || dragging.el !== el) return;

      if (dragging.group) {
        const dx = e.clientX - dragging.startX;
        const dy = e.clientY - dragging.startY;
        dragging.group.forEach((m) => {
          let left = m.startLeft + dx;
          let top = m.startTop + dy;
          const maxLeft = Math.max(window.innerWidth - m.w, 0);
          const maxTop = Math.max(window.innerHeight - m.h, 0);
          left = Math.min(Math.max(left, 0), maxLeft);
          top = Math.min(Math.max(top, 0), maxTop);
          const leftPct = (left / window.innerWidth) * 100;
          const topPct = (top / window.innerHeight) * 100;
          m.el.style.left = `${leftPct}%`;
          m.el.style.top = `${topPct}%`;
          m.el.style.right = 'auto';
          m.el.style.bottom = 'auto';
          m.el.classList.add('custom-pos');
          state.positions[m.key] = { ...(state.positions[m.key] || {}), left: leftPct, top: topPct };
        });
        return;
      }

      let left = e.clientX - dragging.offsetX;
      let top = e.clientY - dragging.offsetY;

      const maxLeft = Math.max(window.innerWidth - dragging.w, 0);
      const maxTop = Math.max(window.innerHeight - dragging.h, 0);
      left = Math.min(Math.max(left, 0), maxLeft);
      top = Math.min(Math.max(top, 0), maxTop);

      const leftPct = (left / window.innerWidth) * 100;
      const topPct = (top / window.innerHeight) * 100;

      el.style.left = `${leftPct}%`;
      el.style.top = `${topPct}%`;
      el.style.right = 'auto';
      el.style.bottom = 'auto';
      el.classList.add('custom-pos');

      state.positions[key] = { ...(state.positions[key] || {}), left: leftPct, top: topPct };
    });

    const stopDrag = (e) => {
      if (!dragging || dragging.el !== el) return;
      try { el.releasePointerCapture(e.pointerId); } catch (_) {}
      if (dragging.group) {
        dragging.group.forEach((m) => m.el.classList.remove('dragging'));
      } else {
        el.classList.remove('dragging');
      }
      dragging = null;
    };

    el.addEventListener('pointerup', stopDrag);
    el.addEventListener('pointercancel', stopDrag);
  }

  function makeDraggable(id) {
    makeDraggableEl(document.getElementById(`panel-${id}`), id);
  }

  function makeBadgeDraggable(statId) {
    makeDraggableEl(document.querySelector(`.stat-circle[data-stat="${statId}"]`), `badge-${statId}`);
  }

  function makeTopRightDraggable(id) {
    makeDraggableEl(document.getElementById(id), `topright-${id}`);
  }

  // ═══════════════════════════════════════════════
  // Menu de ajustes
  // ═══════════════════════════════════════════════

  function buildThemeOptions() {
    const wrap = document.getElementById('theme-options');
    const themes = [
      { id: 'classic', label: 'Classico' },
      { id: 'minimal', label: 'Minimalista' },
      { id: 'neon', label: 'Neon' },
      { id: 'retro', label: 'Retro' },
      { id: 'tatico', label: 'Tatico' },
    ];
    themes.forEach((t) => {
      const btn = document.createElement('button');
      btn.textContent = t.label;
      btn.dataset.theme = t.id;
      btn.addEventListener('click', () => setTheme(t.id));
      wrap.appendChild(btn);
    });
    refreshThemeButtons();
  }

  function refreshThemeButtons() {
    document.querySelectorAll('#theme-options button').forEach((b) => {
      b.classList.toggle('active', b.dataset.theme === state.theme);
    });
  }

  function setTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    refreshThemeButtons();
  }

  function buildShapeOptions() {
    const wrap = document.getElementById('shape-options');
    const shapes = [
      { id: 'circle', label: 'Circular' },
      { id: 'square', label: 'Quadrado' },
      { id: 'prism', label: 'Prisma' },
      { id: 'diamond', label: 'Diagonal' },
    ];
    shapes.forEach((s) => {
      const btn = document.createElement('button');
      btn.textContent = s.label;
      btn.dataset.shape = s.id;
      btn.addEventListener('click', () => setShape(s.id));
      wrap.appendChild(btn);
    });
    refreshShapeButtons();
  }

  function refreshShapeButtons() {
    document.querySelectorAll('#shape-options button').forEach((b) => {
      b.classList.toggle('active', b.dataset.shape === state.shape);
    });
  }

  function setShape(shape) {
    state.shape = shape;
    document.documentElement.setAttribute('data-shape', shape);
    refreshShapeButtons();
  }

  function buildSpeedoStyleOptions() {
    const wrap = document.getElementById('speedo-style-options');
    if (!wrap) return;
    const styles = [
      { id: 'circular', label: 'Circular' },
      { id: 'bar', label: 'Retangular' },
      { id: 'digital', label: 'Digital' },
      { id: 'analog', label: 'Analogico' },
    ];
    styles.forEach((s) => {
      const btn = document.createElement('button');
      btn.textContent = s.label;
      btn.dataset.speedoStyle = s.id;
      btn.addEventListener('click', () => setSpeedometerStyle(s.id));
      wrap.appendChild(btn);
    });
    refreshSpeedoStyleButtons();
  }

  function refreshSpeedoStyleButtons() {
    document.querySelectorAll('#speedo-style-options button').forEach((b) => {
      b.classList.toggle('active', b.dataset.speedoStyle === state.speedometerStyle);
    });
  }

  function setSpeedometerStyle(style) {
    state.speedometerStyle = style;
    document.documentElement.setAttribute('data-speedo-style', style);
    refreshSpeedoStyleButtons();
  }

  // ═══════════════════════════════════════════════
  // Cor por badge (borda/anel e icone, independentes) - aba Badges
  // ═══════════════════════════════════════════════

  // Le a cor padrao do tema pro badge (definida em themes.css como
  // --c-health etc.) direto do computed style, ja resolvida em hex
  // pelo navegador - assim o input[type=color] recebe um valor valido
  // mesmo sem o jogador ter escolhido uma cor customizada ainda.
  function defaultBadgeColor(statId) {
    const el = document.querySelector(`.stat-circle[data-stat="${statId}"]`);
    if (!el) return '#ffffff';
    const value = getComputedStyle(el).getPropertyValue('--ring-color').trim();
    return value || '#ffffff';
  }

  function applyBadgeColor(statId, colors) {
    const el = document.querySelector(`.stat-circle[data-stat="${statId}"]`);
    if (!el) return;
    if (colors && colors.border) el.style.setProperty('--ring-color', colors.border);
    else el.style.removeProperty('--ring-color');
    if (colors && colors.icon) el.style.setProperty('--icon-color', colors.icon);
    else el.style.removeProperty('--icon-color');
    el.classList.toggle('icon-filled', !!(colors && colors.filled));
  }

  function applyAllBadgeColors() {
    BADGE_STATS.forEach((b) => applyBadgeColor(b.id, state.badgeColors[b.id]));
  }

  function buildBadgeColorOptions() {
    const wrap = document.getElementById('badge-color-list');
    if (!wrap || wrap.childElementCount) return;

    BADGE_STATS.forEach((b) => {
      const card = document.createElement('div');
      card.className = 'setting-card wide';
      card.dataset.search = `cor badge ${b.label.toLowerCase()} borda icone`;
      card.innerHTML = `
        <div class="setting-card-icon"><svg><use href="#${b.icon}"/></svg></div>
        <div class="setting-card-body full">
          <h3>${b.label}</h3>
          <div class="badge-color-row">
            <label class="badge-color-field">Borda<input type="color" class="badge-color-input" data-stat="${b.id}" data-part="border"></label>
            <label class="badge-color-field">Icone<input type="color" class="badge-color-input" data-stat="${b.id}" data-part="icon"></label>
            <div class="badge-fill-toggle" data-stat="${b.id}">
              <button type="button" class="badge-fill-btn" data-stat="${b.id}" data-fill="outline">Contorno</button>
              <button type="button" class="badge-fill-btn" data-stat="${b.id}" data-fill="filled">Preenchido</button>
            </div>
            <button type="button" class="badge-color-reset" data-stat="${b.id}">Restaurar</button>
          </div>
        </div>
      `;
      wrap.appendChild(card);
    });

    wrap.querySelectorAll('.badge-color-input').forEach((input) => {
      input.addEventListener('input', () => {
        const statId = input.dataset.stat;
        const part = input.dataset.part;
        if (!state.badgeColors[statId]) state.badgeColors[statId] = {};
        state.badgeColors[statId][part] = input.value;
        applyBadgeColor(statId, state.badgeColors[statId]);
      });
    });

    wrap.querySelectorAll('.badge-fill-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const statId = btn.dataset.stat;
        if (!state.badgeColors[statId]) state.badgeColors[statId] = {};
        state.badgeColors[statId].filled = btn.dataset.fill === 'filled';
        applyBadgeColor(statId, state.badgeColors[statId]);
        refreshBadgeFillButtons(statId);
      });
    });

    wrap.querySelectorAll('.badge-color-reset').forEach((btn) => {
      btn.addEventListener('click', () => {
        const statId = btn.dataset.stat;
        delete state.badgeColors[statId];
        applyBadgeColor(statId, null);
        syncBadgeColorInputs();
      });
    });
  }

  function refreshBadgeFillButtons(statId) {
    const filled = !!(state.badgeColors[statId] && state.badgeColors[statId].filled);
    document.querySelectorAll(`.badge-fill-btn[data-stat="${statId}"]`).forEach((btn) => {
      btn.classList.toggle('active', (btn.dataset.fill === 'filled') === filled);
    });
  }

  function syncBadgeColorInputs() {
    BADGE_STATS.forEach((b) => {
      const saved = state.badgeColors[b.id] || {};
      const borderInput = document.querySelector(`.badge-color-input[data-stat="${b.id}"][data-part="border"]`);
      const iconInput = document.querySelector(`.badge-color-input[data-stat="${b.id}"][data-part="icon"]`);
      if (borderInput) borderInput.value = saved.border || defaultBadgeColor(b.id);
      if (iconInput) iconInput.value = saved.icon || defaultBadgeColor(b.id);
      refreshBadgeFillButtons(b.id);
    });
  }

  function applyAccentColor(color) {
    state.accentColor = color || false;
    if (color) {
      document.documentElement.style.setProperty('--accent', color);
    } else {
      document.documentElement.style.removeProperty('--accent');
    }
    const input = document.getElementById('opt-accent-color');
    if (input && color) input.value = color;
  }

  // Radar/bussola "sempre visivel" mexem em native do jogo do lado
  // Lua - ao contrario de tema/cor/formato (so' CSS local), precisam
  // desse aviso extra pro client aplicar na hora, sem esperar o Salvar.
  function syncMapToggles() {
    post('setMapToggles', { alwaysShowRadar: state.alwaysShowRadar, alwaysShowCompass: state.alwaysShowCompass });
  }

  // Unidade de velocidade tambem e' calculada no Lua (GetVehicleHudData
  // converte a velocidade crua ali) - sem isso o velocimetro so' mudaria
  // de km/h pra mph depois de clicar em Salvar.
  function syncSpeedUnit() {
    post('setSpeedUnit', { speedUnit: state.speedUnit });
  }

  function applyUltrawide(on) {
    state.ultrawide = !!on;
    document.body.classList.toggle('ultrawide', state.ultrawide);
  }

  // So' troca as variaveis --c-* (ver html.colorblind-mode em themes.css) -
  // nao mexe no tema/formato escolhido, os dois convivem juntos.
  function applyColorblindMode(on) {
    state.colorblindMode = !!on;
    document.documentElement.classList.toggle('colorblind-mode', state.colorblindMode);
  }

  function applyShowPlayerId(show) {
    state.showPlayerId = !!show;
    const el = document.getElementById('player-id-row');
    if (el) el.classList.toggle('hidden', !state.showPlayerId);
  }

  function applyShowMoney(show) {
    state.showMoney = !!show;
    const el = document.getElementById('money-row');
    if (el) el.classList.toggle('hidden', !state.showMoney);
  }

  function applyShowClock(show) {
    state.showClock = !!show;
    const el = document.getElementById('clock-row');
    if (el) el.classList.toggle('hidden', !state.showClock);
  }

  function applyShowFpsPing(show) {
    state.showFpsPing = !!show;
    const el = document.getElementById('fps-ping-row');
    if (el) el.classList.toggle('hidden', !state.showFpsPing);
  }

  // Modo Cinema - so' opacidade (a transicao suave fica no CSS), sem
  // desmontar nada, pra voltar exatamente como estava ao desligar.
  function applyCinematicMode(on) {
    cinematicMode = !!on;
    document.getElementById('hud').classList.toggle('cinematic-hidden', cinematicMode);
  }

  // Bolinha do alcance de voz (1 Baixo / 2 Normal / 3 Medio / 4 Alto) -
  // client/voice.lua manda o indice atual toda vez que o player troca de
  // alcance (tecla de ciclo do pma-voice). 2 (Normal) e' o padrao do
  // proprio pma-voice, entao comeca com ele ativo ate' a primeira
  // mensagem chegar.
  function setVoiceRangeLevel(level) {
    document.querySelectorAll('.voice-range-dot').forEach((dot) => {
      dot.classList.toggle('active', Number(dot.dataset.level) === level);
    });
  }

  // ═══════════════════════════════════════════════
  // Abas do menu
  // ═══════════════════════════════════════════════

  function switchTab(tabId) {
    document.querySelectorAll('.menu-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabId);
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.dataset.tabPanel === tabId);
    });
    const search = document.getElementById('menu-search-input');
    if (search) search.value = '';
    filterSettings('');
  }

  function filterSettings(query) {
    const term = (query || '').trim().toLowerCase();
    const activePanel = document.querySelector('.tab-panel.active');
    if (!activePanel) return;

    activePanel.querySelectorAll('.setting-card').forEach((card) => {
      if (!term) {
        card.classList.remove('hidden-by-search');
        return;
      }
      const haystack = `${card.dataset.search || ''} ${card.textContent}`.toLowerCase();
      card.classList.toggle('hidden-by-search', !haystack.includes(term));
    });
  }

  // ═══════════════════════════════════════════════
  // Exportar / importar configuracao
  // ═══════════════════════════════════════════════

  // textarea.select() so' seleciona o texto - nao poe na area de
  // transferencia sozinho. execCommand('copy') e' o jeito que realmente
  // funciona dentro do CEF do NUI (navigator.clipboard.writeText exige
  // permissao que o NUI nao concede por padrao).
  function exportConfig() {
    const textarea = document.getElementById('config-text');
    const exportBtn = document.getElementById('btn-export');
    textarea.value = JSON.stringify(state, null, 2);
    textarea.select();

    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch (e) {
      copied = false;
    }

    if (exportBtn) {
      const original = exportBtn.textContent;
      exportBtn.textContent = copied ? 'Copiado!' : 'Selecionado - use Ctrl+C';
      setTimeout(() => { exportBtn.textContent = original; }, 1500);
    }
  }

  function importConfig() {
    const textarea = document.getElementById('config-text');
    const importBtn = document.getElementById('btn-import');
    let parsed;
    try {
      parsed = JSON.parse(textarea.value);
    } catch (e) {
      textarea.value = 'Configuracao invalida - confira o texto colado.';
      return;
    }

    const defaults = defaultSettings();
    Object.keys(defaults).forEach((key) => {
      state[key] = parsed[key] !== undefined ? parsed[key] : defaults[key];
    });

    document.documentElement.setAttribute('data-theme', state.theme);
    document.documentElement.setAttribute('data-shape', state.shape);
    document.documentElement.setAttribute('data-speedo-style', state.speedometerStyle);
    applyAccentColor(state.accentColor);
    applyUltrawide(state.ultrawide);
    applyColorblindMode(state.colorblindMode);
    applyShowPlayerId(state.showPlayerId);
    applyShowMoney(state.showMoney);
    applyShowClock(state.showClock);
    applyShowFpsPing(state.showFpsPing);
    applyAllPositions();
    applyAllBadgeColors();
    refreshThemeButtons();
    refreshShapeButtons();
    refreshSpeedoStyleButtons();
    syncSettingsInputs();
    syncBadgeColorInputs();
    syncMapToggles();
    syncSpeedUnit();

    // sem isso a config importada so' vive na memoria da NUI - some assim
    // que a sessao acaba, igual o botao Salvar, que persiste no KVP
    post('saveSettings', state);
    snapshotBeforeEdit = JSON.parse(JSON.stringify(state));

    if (importBtn) {
      const original = importBtn.textContent;
      importBtn.textContent = 'Importado!';
      setTimeout(() => { importBtn.textContent = original; }, 1500);
    }
  }

  // preenche os controles da aba Geral/Visual/Mapa com o valor atual do state
  function syncSettingsInputs() {
    const perfEl = document.getElementById('opt-performance-mode');
    if (perfEl) perfEl.value = state.performanceMode;

    const speedEl = document.getElementById('opt-speed-unit');
    if (speedEl) speedEl.value = state.speedUnit;

    const ultrawideEl = document.getElementById('opt-ultrawide');
    if (ultrawideEl) ultrawideEl.checked = state.ultrawide;

    const showIdEl = document.getElementById('opt-show-id');
    if (showIdEl) showIdEl.checked = state.showPlayerId;

    const showMoneyEl = document.getElementById('opt-show-money');
    if (showMoneyEl) showMoneyEl.checked = state.showMoney;

    const showClockEl = document.getElementById('opt-show-clock');
    if (showClockEl) showClockEl.checked = state.showClock;

    const showFpsPingEl = document.getElementById('opt-show-fps-ping');
    if (showFpsPingEl) showFpsPingEl.checked = state.showFpsPing;

    const alwaysRadarEl = document.getElementById('opt-always-radar');
    if (alwaysRadarEl) alwaysRadarEl.checked = state.alwaysShowRadar;

    const alwaysCompassEl = document.getElementById('opt-always-compass');
    if (alwaysCompassEl) alwaysCompassEl.checked = state.alwaysShowCompass;

    const accentEl = document.getElementById('opt-accent-color');
    if (accentEl && state.accentColor) accentEl.value = state.accentColor;

    const colorblindEl = document.getElementById('opt-colorblind-mode');
    if (colorblindEl) colorblindEl.checked = state.colorblindMode;
  }

  // ═══════════════════════════════════════════════
  // Painel de controle do veiculo
  // ═══════════════════════════════════════════════

  function openVehicleControl(vehicleData) {
    document.getElementById('vehicle-control').classList.remove('hidden');
    renderVehicleControl(vehicleData || {});
  }

  function closeVehicleControl() {
    document.getElementById('vehicle-control').classList.add('hidden');
  }

  function renderVehicleControl(v) {
    const setActive = (action, active) => {
      const btn = document.querySelector(`.vc-btn[data-action="${action}"]`);
      if (btn) btn.classList.toggle('active', !!active);
    };
    setActive('engine', v.engineRunning);
    setActive('lock', v.locked);
    setActive('headlights', v.headlights);

    document.querySelectorAll('.vc-btn[data-action="window"]').forEach((btn) => {
      const idx = btn.dataset.index;
      btn.classList.toggle('active', !!(v.windows && v.windows[idx]));
    });
  }

  function enterEditMode() {
    editMode = true;
    snapshotBeforeEdit = JSON.parse(JSON.stringify(state));
    document.body.classList.add('edit-mode');
    document.getElementById('edit-toolbar').classList.remove('hidden');
  }

  function exitEditMode(discard) {
    editMode = false;
    document.body.classList.remove('edit-mode');
    document.getElementById('edit-toolbar').classList.add('hidden');
    clearSelection();

    if (discard && snapshotBeforeEdit) {
      state.theme = snapshotBeforeEdit.theme;
      state.shape = snapshotBeforeEdit.shape;
      state.positions = snapshotBeforeEdit.positions;
      document.documentElement.setAttribute('data-theme', state.theme);
      document.documentElement.setAttribute('data-shape', state.shape);
      applyAllPositions();
      refreshThemeButtons();
      refreshShapeButtons();
    }
    snapshotBeforeEdit = null;
  }

  function openMenu() {
    document.getElementById('menu').classList.remove('hidden');
  }

  function closeMenu(discardEdits) {
    if (editMode) exitEditMode(discardEdits !== false);
    document.getElementById('menu').classList.add('hidden');
    post('closeMenu');
  }

  // ═══════════════════════════════════════════════
  // Notificacoes (toast no topo da tela) - salvar config, troca de
  // alcance de voz (client/voice.lua), etc. Empilha varias (#notify-stack
  // e' uma coluna), cada uma some sozinha depois de alguns segundos.
  // ═══════════════════════════════════════════════

  function showNotify(message, color) {
    const stack = document.getElementById('notify-stack');
    if (!stack) return;

    const toast = document.createElement('div');
    toast.className = 'notify-toast';
    if (color) toast.style.setProperty('--notify-color', color);
    toast.innerHTML = `<span class="notify-toast-dot"></span><span>${message}</span>`;
    stack.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('visible'));

    setTimeout(() => {
      toast.classList.remove('visible');
      setTimeout(() => toast.remove(), 250);
    }, 3000);
  }

  // ═══════════════════════════════════════════════
  // Eventos vindos do client Lua (NUI messages)
  // ═══════════════════════════════════════════════

  window.addEventListener('message', (event) => {
    const { action, data } = event.data || {};
    if (action === 'updateHud') renderHud(data);
    if (action === 'showHud') document.getElementById('hud').classList.toggle('hidden', !data.visible);
    if (action === 'toggleMenu') {
      if (data.visible) openMenu();
      else closeMenu(true);
    }
    if (action === 'toggleVehicleControl') {
      if (data.visible) openVehicleControl(data.vehicle);
      else closeVehicleControl();
    }
    if (action === 'notify') showNotify(data.message, data.color);
    if (action === 'voiceRange') setVoiceRangeLevel(data.index);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!document.getElementById('menu').classList.contains('hidden')) {
      closeMenu(true);
    } else if (!document.getElementById('vehicle-control').classList.contains('hidden')) {
      post('closeVehicleControl');
    }
  });

  // ═══════════════════════════════════════════════
  // Inicializacao
  // ═══════════════════════════════════════════════

  function applyLoadedSettings(saved) {
    const defaults = defaultSettings();
    if (saved) {
      Object.keys(defaults).forEach((key) => {
        state[key] = saved[key] !== undefined ? saved[key] : defaults[key];
      });
      applyEnabledStats(saved.enabledStats);
    }
    document.documentElement.setAttribute('data-theme', state.theme);
    document.documentElement.setAttribute('data-shape', state.shape);
    document.documentElement.setAttribute('data-speedo-style', state.speedometerStyle);
    applyAccentColor(state.accentColor);
    applyUltrawide(state.ultrawide);
    applyColorblindMode(state.colorblindMode);
    applyShowPlayerId(state.showPlayerId);
    applyShowMoney(state.showMoney);
    applyShowClock(state.showClock);
    applyShowFpsPing(state.showFpsPing);
    applyAllPositions();
    applyAllBadgeColors();
    refreshThemeButtons();
    refreshShapeButtons();
    refreshSpeedoStyleButtons();
    syncSettingsInputs();
    syncBadgeColorInputs();
    syncMapToggles();
    syncSpeedUnit();
  }

  function init() {
    injectShapeStyles();
    setVoiceRangeLevel(2); // Normal - padrao do proprio pma-voice, ate' a 1a mensagem de voiceRange chegar
    buildCompassTape();
    buildThemeOptions();
    buildShapeOptions();
    buildSpeedoStyleOptions();
    buildBadgeColorOptions();
    DRAGGABLE_IDS.forEach(makeDraggable);
    BADGE_STATS.forEach((b) => makeBadgeDraggable(b.id));
    TOPRIGHT_WIDGET_IDS.forEach(makeTopRightDraggable);

    // clica fora de qualquer elemento arrastavel (area vazia da tela)
    // durante o modo de edicao -> limpa a selecao multipla. Clique dentro
    // do #edit-toolbar (a barra de "Tamanho" no rodape) NAO conta como
    // "fora" - senao o primeiro clique no slider desmarcava a selecao
    // antes de dar tempo de arrastar ele.
    document.body.addEventListener('pointerdown', (e) => {
      if (!editMode) return;
      if (e.target.closest('.draggable-target')) return;
      if (e.target.closest('#edit-toolbar')) return;
      clearSelection();
    });

    // abas
    document.querySelectorAll('.menu-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // busca
    const searchInput = document.getElementById('menu-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', () => filterSettings(searchInput.value));
    }

    // aba Geral
    const perfEl = document.getElementById('opt-performance-mode');
    if (perfEl) perfEl.addEventListener('change', () => { state.performanceMode = perfEl.value; });

    const speedEl = document.getElementById('opt-speed-unit');
    if (speedEl) speedEl.addEventListener('change', () => { state.speedUnit = speedEl.value; syncSpeedUnit(); });

    const ultrawideEl = document.getElementById('opt-ultrawide');
    if (ultrawideEl) ultrawideEl.addEventListener('change', () => applyUltrawide(ultrawideEl.checked));

    const showIdEl = document.getElementById('opt-show-id');
    if (showIdEl) showIdEl.addEventListener('change', () => { state.showPlayerId = showIdEl.checked; applyShowPlayerId(state.showPlayerId); });

    const showMoneyEl = document.getElementById('opt-show-money');
    if (showMoneyEl) showMoneyEl.addEventListener('change', () => { state.showMoney = showMoneyEl.checked; applyShowMoney(state.showMoney); });

    const showClockEl = document.getElementById('opt-show-clock');
    if (showClockEl) showClockEl.addEventListener('change', () => { state.showClock = showClockEl.checked; applyShowClock(state.showClock); });

    const showFpsPingEl = document.getElementById('opt-show-fps-ping');
    if (showFpsPingEl) showFpsPingEl.addEventListener('change', () => { state.showFpsPing = showFpsPingEl.checked; applyShowFpsPing(state.showFpsPing); });

    const cinematicEl = document.getElementById('opt-cinematic-mode');
    if (cinematicEl) {
      cinematicEl.checked = cinematicMode;
      cinematicEl.addEventListener('change', () => applyCinematicMode(cinematicEl.checked));
    }

    // aba Visual
    const accentEl = document.getElementById('opt-accent-color');
    if (accentEl) accentEl.addEventListener('input', () => applyAccentColor(accentEl.value));

    const accentResetBtn = document.getElementById('btn-accent-reset');
    if (accentResetBtn) accentResetBtn.addEventListener('click', () => applyAccentColor(false));

    const colorblindEl = document.getElementById('opt-colorblind-mode');
    if (colorblindEl) colorblindEl.addEventListener('change', () => {
      applyColorblindMode(colorblindEl.checked);
      syncBadgeColorInputs();
    });

    // aba Mapa
    const alwaysRadarEl = document.getElementById('opt-always-radar');
    if (alwaysRadarEl) alwaysRadarEl.addEventListener('change', () => { state.alwaysShowRadar = alwaysRadarEl.checked; syncMapToggles(); });

    const alwaysCompassEl = document.getElementById('opt-always-compass');
    if (alwaysCompassEl) alwaysCompassEl.addEventListener('change', () => { state.alwaysShowCompass = alwaysCompassEl.checked; syncMapToggles(); });

    // aba Editor
    document.getElementById('btn-edit-toggle').addEventListener('click', () => {
      if (editMode) exitEditMode(true);
      else enterEditMode();
    });

    // volta so' as posicoes/tamanhos arrastados (paineis + badges) pro
    // padrao, sem mexer em tema/cor/formato - continua precisando
    // clicar em Salvar depois, igual qualquer outro ajuste da aba
    document.getElementById('btn-reset-positions').addEventListener('click', () => {
      state.positions = {};
      applyAllPositions();
      clearSelection();
      // se estiver no modo de edicao, atualiza o snapshot tambem -
      // senao um "Mover elementos" pra sair sem salvar desfaria o reset
      if (editMode) snapshotBeforeEdit = JSON.parse(JSON.stringify(state));
    });

    // barra de "Tamanho" (aparece no rodape com pelo menos 1 elemento
    // selecionado) - aplica a mesma escala (100%-200%) em todos os
    // elementos selecionados no momento
    const scaleSlider = document.getElementById('opt-element-scale');
    if (scaleSlider) {
      scaleSlider.addEventListener('input', () => {
        const pct = Number(scaleSlider.value);
        const label = document.getElementById('element-scale-value');
        if (label) label.textContent = `${pct}%`;

        const scale = pct / 100;
        selectedKeys.forEach((key) => {
          state.positions[key] = { ...(state.positions[key] || {}), scale };
          applyPositionEl(draggableRegistry.get(key), key);
        });
      });
    }

    const exportBtn = document.getElementById('btn-export');
    if (exportBtn) exportBtn.addEventListener('click', exportConfig);

    const importBtn = document.getElementById('btn-import');
    if (importBtn) importBtn.addEventListener('click', importConfig);

    document.getElementById('btn-save').addEventListener('click', () => {
      post('saveSettings', state);
      snapshotBeforeEdit = JSON.parse(JSON.stringify(state));
      if (editMode) exitEditMode(false);
      showNotify('Configuracoes salvas!', '#5be48a');
    });

    document.getElementById('btn-reset').addEventListener('click', () => {
      post('resetSettings').then((defaults) => {
        applyLoadedSettings(defaults || defaultSettings());
        if (editMode) exitEditMode(false);
      });
    });

    document.getElementById('btn-close').addEventListener('click', () => closeMenu(true));

    // painel de controle do veiculo
    const vcClose = document.getElementById('vc-close');
    if (vcClose) vcClose.addEventListener('click', () => post('closeVehicleControl'));

    document.querySelectorAll('.vc-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        post('vehicleAction', { action: btn.dataset.action, index: btn.dataset.index }).then((result) => {
          if (result && result.success) btn.classList.toggle('active', !!result.state);
        });
      });
    });

    post('uiReady').then((saved) => applyLoadedSettings(saved));
  }

  document.addEventListener('DOMContentLoaded', init);
})();
