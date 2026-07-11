# mk-hud

HUD completa e customizavel pra QBX + ox_inventory: vida/needs, radar,
bussola, velocimetro por tipo de veiculo, controle de veiculo, cinto de
seguranca, alcance de voz (pma-voice) e um menu de ajustes com varios
temas.

## Instalar

1. Solte a pasta `mk-hud` em `resources/` (aqui ja fica dentro de
   `[standalone]/`).
2. Garanta que ela sobe no `server.cfg` - `ensure mk-hud` (ou o
   `ensure [standalone]` que ja sobe a pasta inteira), depois do
   `qbx_core` e do `ox_inventory`.
3. Troque `html/images/logo.svg` pela logo real da cidade (mesmo nome
   de arquivo).
4. Ajuste `shared/config.lua` se precisar: nome dos itens que liberam
   radar/bussola, framework/inventario, cor e distancia do alcance de
   voz, etc. Os valores padrao ja funcionam sem mexer em nada.
5. (Opcional) Se usar `pma-voice`, nao precisa configurar nada - a HUD
   detecta ele sozinha e adiciona o 4o nivel de alcance de voz.
6. Reinicie o resource (`restart mk-hud`) ou reconecte no servidor.

## O que tem na HUD

- **Status do personagem**: vida, colete, fome, sede, sono, higiene,
  estresse e estamina, em badges com o formato/cor que voce escolher no
  menu. Colete/estamina/estresse so' aparecem quando fazem sentido
  (colete > 0, correndo, estressado de verdade).
- **Radar e bussola**: aparecem com o relogio digital ou a bussola no
  inventario (ou sempre, se ligar isso no menu). O radar em si e' o
  minimapa nativo do jogo - a HUD nao mexe na posicao/tamanho dele, so'
  organiza os outros paineis ao redor.
- **Velocimetro adaptavel**: muda de acordo com o veiculo - carro/moto
  (marcha, combustivel, motor, nitro, 4 estilos visuais a sua escolha),
  bicicleta (cadencia/batimento), barco (trim), aviao/helicoptero
  (altitude, velocidade vertical, horizonte artificial, aviso de
  estol) e trem (so' velocidade).
- **Canto superior direito**: microfone (acende falando perto),
  radio (frequencia + indicador de transmissao, se voce plugar um
  script de radio), relogio, passaporte (CitizenID), dinheiro
  (carteira/banco), contador de FPS/ping, e 4 bolinhas mostrando o
  alcance de voz atual (Baixo/Normal/Medio/Alto).
- **Alcance de voz (pma-voice)**: adiciona um 4o nivel ("Medio") no
  ciclo de troca de alcance, mostra as 4 bolinhas coloridas e uma
  notificacao toda vez que voce troca (tecla configurada em
  `voice_defaultCycle` no `server.cfg`).
- **Alarme de cinto**: apita com som nativo do jogo (3D, quem esta' do
  lado de fora tambem ouve) se voce ligar o motor sem colocar o cinto.
  Nao apita em moto/bicicleta/barco/aviao/trem.
- **Controle de veiculo** (`F3` ou `/vehiclecontrol`): liga/desliga
  motor, trava/destrava portas, farois e os 4 vidros. Pisca-esquerda/
  direita/alerta e cruise control com atalhos de teclado.
- **Modo Cinema**: esconde a HUD inteira suavemente, ideal pra gravar
  video ou tirar print - so' vale pra sessao atual, nao fica salvo.
- **Menu de ajustes** (`/hudmenu`): 5 temas visuais, 4 formatos de
  badge, cor de destaque customizavel, modo daltonico, unidade de
  velocidade (km/h ou mph), modo de performance, e um editor pra
  arrastar/redimensionar qualquer elemento da tela (com selecao
  multipla e exportar/importar configuracao).

## Atualizando a HUD depois de mexer no CSS/JS

O sistema de arquivos do FiveM as vezes nao sincroniza um **arquivo
novo** (que nunca existiu antes) pra quem ja esta conectado so' com
`restart mk-hud` - precisa de uma reconexao completa (sair do servidor
e entrar de novo). Foi exatamente isso que aconteceu com o formato dos
badges: criamos um `shapes.css` novo e ele nunca chegou a ser baixado
de verdade, entao os botoes de formato mudavam de estado mas nada
mudava na tela.

Por causa disso, o formato dos badges **nao e' mais um arquivo CSS
separado** - as regras ficam embutidas dentro do proprio `html/app.js`
(funcao `injectShapeStyles`, que cria uma `<style>` na pagina). Como o
`app.js` e' um arquivo que ja vinha desde o inicio (nao e' novo), ele
sincroniza normal com um simples restart do resource. Pra evitar cair
nesse mesmo problema de novo:

- **Prefira editar arquivos que ja existem** (`style.css`, `themes.css`,
  `app.js`) em vez de criar arquivos novos em `html/`.
- Se precisar mesmo criar um arquivo novo, depois de adicionar ele no
  `fxmanifest.lua` e subir pro servidor, **peca pra quem for testar sair
  e reconectar** (nao so' dar restart no resource) na primeira vez.
- Os links em `html/index.html` tem um `?v=4` no final - toda vez que
  editar `style.css`/`themes.css`, sobe esse numero (`?v=5`, `?v=6`...)
  nos dois lugares, pra forcar o NUI a buscar a versao nova mesmo se o
  cache dele for teimoso.
- Se mesmo assim uma mudanca "nao pegar": saia do FiveM (fechar o
  launcher inteiro, nao so' desconectar) e entre de novo.

## Comandos / atalhos

- `/hudmenu`: abre o menu de ajustes (painel com abas: Geral, Visual,
  Veiculo, Mapa, Editor, Sobre). Sem atalho de tecla por padrao - so' o
  comando mesmo (`Config.Menu.keyBind` esta `false` em
  `shared/config.lua`; se quiser religar uma tecla depois e' so' trocar
  por algo como `'F6'`). `ToggleMenu` (`client/customize.lua`) tem um
  cooldown de 300ms e espera 1 frame antes de pegar o foco do NUI - e'
  a correcao pra um bug conhecido do proprio FiveM onde o input que
  disparou o comando fica "preso" e reexecuta sozinho, fazendo o menu
  abrir/fechar em sequencia rapida.
- `/vehiclecontrol` ou tecla **F3**: abre o painel de controle do
  veiculo (motor, trava, farois, vidros). Se voce ja tinha usado uma
  versao anterior onde essa tecla era G, o FiveM guarda o vinculo antigo
  nas suas configuracoes de cliente e nao troca sozinho so' porque o
  script mudou - precisa ir em **ESC > Configuracoes > Vinculos de
  Tecla > FiveM**, procurar "Abrir controle do veiculo" e trocar pra F3
  (ou limpar o vinculo) manualmente uma vez.
- Setas esquerda/direita: pisca. Seta baixo: pisca-alerta. **Caps
  Lock**: cruise control. Tudo configuravel em `Config.VehicleKeybinds`
  / `Config.VehicleControl` no `shared/config.lua`. O cinto de
  seguranca **nao** e' controlado por aqui - veja a secao abaixo.
- `/hudtestnitro`: liga/desliga uma barra de nitro de teste (util pra
  testar o layout antes de plugar um script de nitro de verdade).

## Menu de ajustes (painel com abas)

O `/hudmenu` abre um painel com 6 abas. O visual foi refeito usando
como referencia a biblioteca de componentes
[ui.mriqbox.com.br](https://ui.mriqbox.com.br) (feita pra HUD/paineis
de cidade FiveM) - so' consultamos a lista de componentes dela (e' um
app React fechado, sem codigo aberto pra copiar), entao os tokens de
design (fundo/card/muted/borda/input em `style.css`, secao "Menu de
ajustes + painel de veiculo") seguem o padrao shadcn/ui que e' a base
real dessa biblioteca - botoes com variantes
default/destructive/outline, abas em "segmented control", switch e
select no mesmo estilo. A cor de destaque (accent) continua vindo do
tema escolhido na aba Visual, entao o painel muda de cor junto com a
HUD.

- **Geral**: modo de performance (Normal/Balanceado/Economico - muda o
  intervalo de atualizacao da HUD, `Config.PerformanceModes` em
  `shared/config.lua`), unidade de velocidade (km/h ou mph), tela
  ultrawide (puxa os paineis das bordas pra dentro, veja
  `body.ultrawide` em `html/style.css`), e tres toggles pro canto
  superior direito: "Mostrar relogio" (ligado por padrao), "Mostrar ID
  do jogador" e "Mostrar dinheiro" (carteira + banco, formatados em
  `R$` - esses dois **desativados por padrao**, o player liga se
  quiser). Ao contrario do radar/bussola "sempre visivel" (aba Mapa),
  esses tres sao so' visual/local - nao precisam de nenhum native do
  jogo pra LIGAR/DESLIGAR, entao aplicam na hora sem precisar de um
  callback tipo `setMapToggles`. O relogio vem de `GetGameTime()`
  (`client/state.lua`, formata `GetClockHours()`/`GetClockMinutes()`
  como "HH:MM"), o ID de `GetPlayerServerId` (`ServerId`) e o dinheiro
  de `GetCash()`/`GetBank()` (le' `PlayerData.money.cash`/`.bank`,
  mesmo formato do qbx/qb-core) - os tres mandados todo tick do loop
  principal (`client/main.lua`) independente do toggle; quem decide
  mostrar ou esconder e' so' o front-end (`applyShowClock`/
  `applyShowPlayerId`/`applyShowMoney` em `html/app.js`).

  O modo Economico (500ms entre pacotes do Lua) nao fica "travado"
  porque o `html/app.js` interpola os valores numericos (vida/colete/
  fome/sede/sono/higiene/estresse/estamina, velocidade, combustivel/
  motor/nitro, bussola, e os extras do velocimetro por tipo de veiculo)
  no front-end: em vez de aplicar `data.X` direto, cada pacote novo vira
  um "alvo" (`smoothTo`) e uma rAF (`smoothTick`) anima suavemente a
  partir de onde a tela estava (`smoothFrom`) ate' esse alvo, com a
  duracao da transicao acompanhando o intervalo real configurado (100/
  250/500ms) - assim ela sempre termina bem na hora que o proximo
  pacote chega. A bussola usa `lerpAngle` (caminho mais curto, sem dar
  a volta errada perto de 0/360deg). Visibilidade/texto/booleanos
  (tipo de veiculo, indicadores, radar visivel etc.) continuam
  aplicados na hora em `renderHud()` - so' os numeros sao suavizados.
- **Visual**: design (Classico/Minimalista/Neon/Retro/Tatico), formato dos badges
  de status (Circular/Quadrado/Prisma/Diagonal), uma cor de destaque
  customizavel que sobrescreve a cor do tema escolhido, e um toggle "Modo
  daltonico" que troca as 8 cores de badge (+ combustivel/nitro) por uma
  paleta categorica validada pra CVD (`html.colorblind-mode` em
  `html/themes.css`) - independente do tema/formato escolhido, e uma cor
  customizada por badge (aba Visual, "individual") continua tendo
  prioridade sobre ela, igual ja acontecia com o tema.
- **Veiculo**: estilo do velocimetro (Circular/Retangular/Digital/
  Analogico), atalho pro painel de controle e lista dos atalhos de
  pisca/alerta/cruise.
- **Mapa**: radar/bussola sempre visiveis (ignora a exigencia de
  item/carro - veja "O que cada item libera"), e um aviso de que o
  radar nativo nao e' customizado (veja "Limitacoes conhecidas"). A
  bussola sempre segue a camera (`GetGameplayCamRot`, `client/main.lua`)
  - a opcao de seguir a direcao do personagem foi removida por nao ter
  utilidade real.
- **Editor**: mover elementos (arrastar), redimensionar (clique pra
  selecionar um ou mais - Ctrl+clique pra multiplos - e uma barra no
  rodape deixa de metade ate' o dobro do tamanho original: velocimetro,
  badges, logo da cidade, radar/bussola, tudo que e' arrastavel tambem e'
  redimensionavel), restaurar posicao e tamanho padrao, e
  exportar/importar a configuracao inteira como texto (util pra copiar
  o layout de um PC pra outro).
- **Sobre**: informacoes do resource.

Todas as configuracoes (tema, formato, posicoes, performance, unidade,
ultrawide, cor de destaque, bussola) sao salvas juntas na mesma KVP
(`client/customize.lua`) e aplicadas de novo automaticamente quando a
HUD carrega.

## Controle de veiculo e cruise control

Tudo em `client/vehicle_control.lua`:

- **Painel de controle** (`/vehiclecontrol` ou tecla **F3**, so' funciona
  sendo o motorista): liga/desliga motor, trava/destrava portas, farois
  e os 4 vidros. Chama natives diretamente (`SetVehicleEngineOn`,
  `SetVehicleDoorsLocked` etc.) - sem servidor no meio, sincroniza
  sozinho porque sao natives de veiculo em rede.
- **Pisca/alerta**: setas esquerda/direita/baixo, mostra indicador no
  velocimetro.
- **Cruise control** (Caps Lock): segura a velocidade atual mantendo o
  acelerador sozinho (`SetControlNormal` no eixo do acelerador);
  desativa se voce frear, trocar de banco ou sair do carro.

Os indicadores de pisca/alerta/cruise aparecem como icones no
velocimetro (`#speedo-indicators` em `html/index.html`).

### Cinto de seguranca

A HUD **nao** tem sistema proprio de cinto (toggle, som, ejecao) - isso
e' responsabilidade de um resource dedicado, tipo o
[qbx_seatbelt](https://github.com/Qbox-project/qbx_seatbelt), que ja'
cuida de tudo (tecla G por padrao, som, e ejecao de verdade pelo
para-brisa via `SetFlyThroughWindscreenParams`). A HUD so' **le** o
estado dele pra mostrar o icone de cinto no velocimetro:
`GetSeatbeltState()` (`client/state.lua`) le
`LocalPlayer.state.seatbelt` (o statebag que o qbx_seatbelt mantem) e
retorna `false` se esse resource nao estiver rodando (nesse caso o
icone so' fica sempre vermelho, ja' que ninguem mais informa o estado
real do cinto). Reinventar essa logica na HUD ia so' duplicar (e
possivelmente conflitar com) o que o qbx_seatbelt ja' faz melhor.

## Velocimetro por tipo de veiculo

`GetVehicleType(vehicle)` (`shared/config.lua`) classifica o veiculo
pela classe nativa (`GetVehicleClass`) em `car`, `bike`, `bicycle`,
`boat`, `aircraft` (helicoptero/aviao) ou `train`, e
`GetVehicleTypeExtraData` (`client/vehicle.lua`) monta os dados extras
de cada um. O painel `#panel-speedo` (`html/index.html`) mostra widgets
diferentes conforme o tipo - a troca de visibilidade e' feita por
`updateVehicleTypeGroups()` em `html/app.js`:

| Tipo | O que aparece |
|---|---|
| `car` / `bike` | Combustivel, motor, nitro (se ativo) e os indicadores de pisca/alerta/cruise/cinto - o padrao de sempre |
| `bicycle` | Cadencia (rpm) e batimento cardiaco (bpm) - estimados pela velocidade, nao existe sensor de pedal real no jogo |
| `boat` | Combustivel + trim (inclinacao do motor, `GetEntityPitch`) |
| `aircraft` | Altitude, velocidade vertical, um horizonte artificial simplificado (linha que gira com o roll e desloca com o pitch) e aviso de ESTOL piscando quando a velocidade cai demais |
| `train` | So' a velocidade - sem combustivel/motor/indicadores, que nao fazem sentido pra trem |

So' existe UM design por tipo (sem selecao de "estilos" visuais
alternativos por enquanto). Pra testar os 5 sem precisar entrar em cada
veiculo no jogo, abra `html/index.html` direto num navegador - o modo
de teste (`startMockFeed` em `html/app.js`) cicla pelos 6 tipos a cada
~8s.

## O que cada item libera

| Item (`shared/config.lua`) | Efeito |
|---|---|
| `relogio_digital` no inventario, OU estar dentro de um veiculo | Mostra o radar (minimapa nativo) |
| `bussola` no inventario | Mostra a bussola no topo da tela |

A HUD confere os itens via `exports.ox_inventory:Search('count', item)`
a cada `Config.ItemCheckInterval` ms. Se voce usar outro inventario ou
outro nome de item, mude em `client/items.lua` / `shared/config.lua`.

Aba **Mapa** do menu tambem tem dois toggles que ignoram essa regra por
completo pro player que ligar: "Radar sempre visivel" (mostra o radar
mesmo fora do carro e sem o `relogio_digital`) e "Bussola sempre
visivel" (mostra a bussola mesmo sem o item `bussola`). Sao as
variaveis `AlwaysShowRadar`/`AlwaysShowCompass` (`client/state.lua`,
aplicadas em `client/customize.lua` > `ApplySettings`), usadas com
`or` junto da condicao normal em `client/main.lua`
(`radarVisible`/`compassVisible`) - ou seja, so' adicionam uma forma
extra de mostrar, nunca escondem quando a condicao normal (item/carro)
ja' seria verdadeira.

## Fome / sede / sono / banho / estresse

- **Fome e sede** vem do proprio QBX (metadata `hunger`/`thirst`), a HUD
  so' le - nao decai ela mesma.
- **Sono, banho e estresse** nao existem no core, entao a propria HUD
  controla (decaem/sobem sozinhos com o tempo, configuravel em
  `Config.Needs`) e salva no metadata do personagem
  (`mc_hud_sleep`, `mc_hud_hygiene`, `mc_hud_stress`) pra nao resetar
  quando o player desloga.
- **Sono e banho** vem **desativados** por padrao (`enabled = false` em
  `Config.Needs`) - dependem de um script de cama/chuveiro pra fazer
  sentido, que nao existe aqui. **Estresse vem ativado** por padrao -
  ele nao depende de nenhum script externo, decai (sobe) sozinho so'
  com o `Config.Needs.updateInterval`. Pra religar sono/banho tambem
  (ou desligar estresse), e' so' trocar o `enabled` no need que quiser
  em `shared/config.lua` - com `enabled = false` o badge nem aparece na
  HUD nem decai/salva nada no servidor.
- **Estamina**: some da tela quando o personagem esta parado (ou
  andando) com 100%, e so' aparece enquanto ele corre (ou enquanto
  ainda esta recuperando depois de correr).
- **Estresse**: igual a estamina, so' aparece quando o personagem "esta'
  estressado" de verdade (`Stress > Config.Needs.stress.visibleThreshold`,
  padrao 20) - abaixo disso o badge fica escondido. Sobe sozinho com o
  tempo (`decayPerTick`), entao vai aparecer naturalmente depois de um
  tempo sem nada zerar ele (`exports['mk-hud']:SetStress(0)` etc.).

Pra outros scripts (cama, chuveiro, terapeuta, drogas etc.) mexerem
nesses 3 valores:

```lua
-- do lado do client do player (cama, chuveiro...)
exports['mk-hud']:SetSleep(100)
exports['mk-hud']:AddHygiene(-30)
exports['mk-hud']:SetStress(0)

-- do servidor, mirando um player especifico
exports['mk-hud']:SetPlayerSleep(targetSource, 100)
exports['mk-hud']:SetPlayerHygiene(targetSource, 100)
exports['mk-hud']:SetPlayerStress(targetSource, 0)
```

## Radio

Como o servidor usa voice chat nativo (sem canais de radio embutidos),
a HUD escuta um statebag generico. Qualquer script de radio que voce
plugar so' precisa fazer:

```lua
LocalPlayer.state:set('radioChannel', '104.3', true) -- mostra a frequencia
LocalPlayer.state:set('radioChannel', false, true)   -- esconde de novo
```

Se nada estiver setado, a frequencia simplesmente nao aparece. Mostrada
como "104.3 Hz" (numero + unidade, sem parenteses).

O icone do radio agora fica numa caixinha igual a do microfone
(`.radio-box`, mesmo estilo de `.voice-mic-box`) - e fica **laranja**
quando o player esta transmitindo no radio (classe `.talking`,
igual o microfone fica verde falando por perto). Pra isso funcionar,
seu script de radio precisa setar outro statebag enquanto o push-to-talk
do radio estiver pressionado:

```lua
LocalPlayer.state:set('radioTalking', true, true)  -- comecou a falar no radio
LocalPlayer.state:set('radioTalking', false, true) -- soltou o botao
```

Sem isso, o radio so' mostra a frequencia e nunca fica laranja (nao tem
como a HUD saber que voce esta' transmitindo sem essa informacao vindo
de fora, ja' que o radio em si nao existe aqui - so' o visor).

## Voz / microfone

Sem pma-voice/saltychat, o FiveM nativo nao expoe "distancia/volume" de
voz por script - so' da' pra saber se o player esta falando agora
(`NetworkIsPlayerTalking`). E' isso que a HUD mostra (icone de microfone
acende + barrinhas pulsam enquanto fala). Se um dia voce instalar
pma-voice ou saltychat, e' facil trocar por um valor real de distancia -
o ponto de entrada e' a variavel `talking` em `client/main.lua`.

## Nitro

Nao assumi nenhum script de nitro especifico. A barra aparece quando:

```lua
Entity(veiculo).state:set('nitroActive', true, true)
Entity(veiculo).state:set('nitroLevel', 80, true) -- 0-100
```

ou chamando `exports['mk-hud']:SetNitro(true, 80)` no seu proprio
script de nitro. Sem isso, a barra de nitro simplesmente nao aparece.

## Bussola

Visual inspirado na bussola da prism-hudv2 (fita transparente flutuando
direto sobre o jogo, sem caixa de fundo): marcas a cada 15deg, nome
cardeal (N/NE/L/SE/S/SO/O/NO) nos multiplos de 45deg em destaque (maior/
mais grosso) e o numero do grau nos multiplos de 15deg intermediarios,
mais um marcador central colorido (`--accent` do tema) com a leitura
exata do heading atual (`#compass-heading-readout`) fixa por cima,
sem deslizar com a fita. Tudo isso e' gerado em `buildCompassTape()`/
`updateCompass()` (`html/app.js`); `#panel-compass` (`html/style.css`)
zera o background/padding que os outros paineis herdam de `.panel` por
tema, com `text-shadow` no lugar pra continuar legivel sobre qualquer
cenario do jogo.

## Detalhes tecnicos: temas, formatos e posicoes

- O editor de posicao arrasta os 4 paineis restantes (localizacao,
  bussola, logo, velocimetro), cada um dos 8 badges de status (vida,
  colete, fome, sede, sono, higiene, estresse, estamina) e cada um dos
  5 widgets do canto superior direito (voz, radio, relogio, ID,
  dinheiro) **individualmente** - nao existe mais um bloco unico
  "status" nem "topright" que anda junto; cada elemento tem sua propria
  posicao (chaves `badge-<stat>` e `topright-<id>` dentro de
  `positions`, veja `applyPositionEl`/`makeDraggableEl` em
  `html/app.js`). So' fica valendo depois de clicar em **Salvar**;
  fechar o menu ou clicar em "Mover elementos" de novo sem salvar
  descarta o que voce moveu. A posicao e' salva por KVP (por PC), entao
  cada maquina guarda o proprio layout.

  **Badges condicionais no editor**: colete, estamina e estresse so'
  aparecem de verdade quando fazem sentido (colete > 0, correndo,
  estressado) - o que impediria posicionar eles se o modo de edicao nao
  forcasse mostrar os 3 independente do estado real
  (`editMode || data.X` em `renderHud()`, `html/app.js`). Assim da' pra
  arrastar a estamina/estresse pro lugar certo mesmo parado/calmo, e
  eles voltam ao comportamento normal (escondido quando nao ativo) ao
  sair do modo de edicao.

  **Selecao multipla**: Ctrl (ou Cmd) + clique num elemento arrastavel
  liga/desliga ele numa selecao (contorno azul, `.selected` em
  `html/style.css`) sem iniciar arrasto. Depois, segurar e arrastar
  QUALQUER item que ja' esteja selecionado move o grupo inteiro junto,
  calculando o mesmo delta de movimento pra todos e preservando a
  posicao relativa entre eles (`dragging.group` em `makeDraggableEl`) -
  igual selecionar varios arquivos e arrasta-los juntos na area de
  trabalho do Windows. Clicar num item nao selecionado (sem Ctrl) limpa
  a selecao e volta a arrastar so' aquele; clicar em area vazia da tela
  (fora de qualquer elemento arrastavel) tambem limpa a selecao.
- Pra criar um 4o tema: duplique um bloco `html[data-theme="..."]` em
  `html/themes.css`, adicione em `Config.Designs` (`shared/config.lua`)
  e na lista `themes` de `buildThemeOptions()` em `html/app.js`.
- O formato dos badges (Circular/Quadrado/Prisma/Diagonal - o
  triangular foi removido, o `clip-path` dele bugava e sumia com o
  icone no CEF do FiveM) e' independente do tema - da' pra combinar
  qualquer formato com qualquer cor. As regras CSS ficam dentro de
  `html/app.js` (constante `SHAPE_STYLES` + funcao `injectShapeStyles`)
  em vez de um arquivo `.css` separado - veja o aviso em "Atualizando a
  HUD" mais acima sobre o porque. Pra adicionar um novo formato:
  duplique um bloco `html[data-shape="..."]` dentro de `SHAPE_STYLES`,
  adicione em `Config.BadgeShapes` (`shared/config.lua`) e na lista
  `shapes` de `buildShapeOptions()`.

## Limitacoes conhecidas

- **O radar (minimapa) fica no lugar padrao do jogo - a HUD nao
  customiza a posicao/tamanho dele.** Ja tentamos reposicionar via
  `SetMinimapComponentPosition` (o minimapa nativo e' formado por 3
  componentes internos - `minimap`, `minimap_mask`, `minimap_blur` - que
  precisam ficar sincronizados) em 4 tentativas diferentes, incluindo uma
  que tentava "resetar pros valores de fabrica" com numeros fixos - todas
  quebraram de formas diferentes (inclusive pintando o radar inteiro de
  cinza, porque nao existe um valor de fabrica unico: varia por
  resolucao/safezone do player, entao os 3 componentes ficavam
  desalinhados entre si). Por isso `client/main.lua` **nao chama mais
  `SetMinimapComponentPosition` de jeito nenhum** - so' um toggle de
  `SetRadarBigmapEnabled(true)/(false)` ao iniciar, que forca o jogo a
  redesenhar o minimap do zero (corrige resto visual de versoes antigas)
  sem escrever nenhuma posicao customizada por cima. Se mesmo assim o
  radar aparecer cinza/quebrado depois de atualizar a HUD, e' porque uma
  versao antiga ja deixou uma posicao ruim "gravada" no processo do jogo
  - so' reiniciar o resource nao limpa isso, precisa fechar o FiveM
  inteiro (nao so' desconectar) e abrir de novo. Os OUTROS paineis
  (`panel-status`, `panel-location`) e' que se encaixam ao redor do
  espaco onde o radar padrao fica (canto inferior esquerdo, ~300x210px em
  1080p) - veja `left`/`bottom` deles em `html/style.css`. Se no seu
  monitor/resolucao o radar padrao for um pouco maior/menor que isso, so'
  ajuste esses numeros no CSS (sem risco pro radar em si).
- O grupo de badges (`panel-status`) fica encostado na esquerda por
  padrao e desliza suavemente pro lado do radar (classe `.radar-shift`
  em `html/style.css`, ligada em `renderHud()` de `html/app.js`) sempre
  que o radar aparece (carro ou relogio digital) - e volta quando some.
  Isso so' vale pros badges que ainda estao dentro do grupo (sem posicao
  customizada); se voce arrastar um badge especifico pra outro lugar no
  editor, ele ganha a classe `custom-pos` e vira `position: fixed`
  (veja `.stat-circle.custom-pos` em `html/style.css`) - sai do grupo de
  vez, ignora o slide automatico e fica exatamente onde foi largado,
  independente dos outros badges que continuam no bloco original.
- Essa HUD foi revisada linha a linha, mas eu nao consegui abrir um
  navegador real neste ambiente pra testar visualmente o arrastar dos
  paineis (sem Node/Chromium instalados aqui). O `app.js` tem um modo de
  teste: se voce abrir `html/index.html` direto num navegador (fora do
  FiveM), ele detecta isso e alimenta a HUD com dados falsos animados,
  pra voce conferir os designs e o drag-and-drop antes de colocar no
  servidor.
