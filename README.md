# mk-hud

HUD completa e customizavel pra QBX + ox_inventory: vida/needs, radar,
bussola, velocimetro por tipo de veiculo, controle de veiculo, cinto de
seguranca, alcance de voz (pma-voice) e um menu de ajustes com varios
temas.

## Instalar

1. Solte a pasta `mk-hud` em `resources/`.
2. Garanta que ela sobe no `server.cfg` - `ensure mk-hud` (depois do
   `qbx_core` e do `ox_inventory`).
3. Troque `html/images/logo.svg` pela logo real da cidade (mesmo nome
   de arquivo).
4. Ajuste `shared/config.lua` se precisar (itens, framework, alcance de
   voz etc). Os valores padrao ja funcionam sem mexer em nada.
5. Se usar `pma-voice`, nao precisa configurar nada - a HUD detecta
   sozinha e adiciona o 4o nivel de alcance de voz.
6. Reinicie o resource (`restart mk-hud`) ou reconecte no servidor.

## O que tem na HUD

- **Status**: vida, colete, fome, sede, sono, higiene, estresse e
  estamina, em badges com o formato/cor que voce escolher no menu.
- **Radar e bussola**: aparecem com relogio digital/bussola no
  inventario (ou sempre, se ligar no menu).
- **Velocimetro adaptavel**: muda de acordo com o veiculo - carro/moto
  (marcha, combustivel, motor, nitro), bicicleta (cadencia/batimento),
  barco (trim), aviao/helicoptero (altitude, velocidade vertical,
  horizonte, aviso de estol) e trem (so' velocidade).
- **Canto superior direito**: microfone, radio, relogio, passaporte
  (CitizenID), dinheiro, FPS/ping, e 4 bolinhas do alcance de voz
  (Baixo/Normal/Medio/Alto).
- **Alcance de voz (pma-voice)**: adiciona o nivel "Medio" no ciclo,
  mostra as bolinhas e uma notificacao a cada troca.
- **Alarme de cinto**: apita (som nativo, 3D) se ligar o motor sem
  cinto. Nao apita em moto/bicicleta/barco/aviao/trem.
- **Controle de veiculo** (`F3`): motor, trava, farois, vidros, pisca/
  alerta e cruise control.
- **Modo Cinema**: esconde a HUD inteira suavemente pra gravar video/
  print (so' na sessao atual, nao fica salvo).
- **Menu de ajustes** (`/hudmenu`): temas, formato dos badges, cor de
  destaque, modo daltonico, unidade de velocidade, modo de performance,
  e um editor pra arrastar/redimensionar qualquer elemento da tela.

## Comandos / atalhos

- `/hudmenu` - abre o menu de ajustes. Sem tecla por padrao (so' o
  comando); pra religar uma tecla, troque `Config.Menu.keyBind` em
  `shared/config.lua`.
- `/vehiclecontrol` ou **F3** - painel de controle do veiculo.
- Setas esquerda/direita - pisca. Seta baixo - alerta. **Caps Lock** -
  cruise control. Configuravel em `Config.VehicleKeybinds`.
- `/hudtestnitro` - liga/desliga uma barra de nitro de teste.

Se uma tecla nao mudar sozinha depois de atualizar o script, o FiveM
guarda o vinculo antigo no seu perfil - va em **ESC > Configuracoes >
Vinculos de Tecla > FiveM** e ajuste manualmente uma vez.

## Menu de ajustes (abas)

- **Geral**: modo de performance, unidade de velocidade, ultrawide, e
  toggles pro canto superior direito (relogio, passaporte, dinheiro,
  FPS/ping, modo cinema).
- **Visual**: tema (Classico/Minimalista/Neon/Retro/Tatico), formato
  dos badges, cor de destaque customizavel, modo daltonico, e cor
  individual por badge.
- **Veiculo**: estilo do velocimetro e lista de atalhos.
- **Mapa**: radar/bussola sempre visiveis, ignorando a exigencia de
  item/carro.
- **Editor**: arrastar/redimensionar qualquer elemento (Ctrl+clique
  seleciona varios de uma vez), restaurar padrao, exportar/importar
  configuracao como texto.
- **Sobre**: informacoes do resource.

Tudo e' salvo junto numa KVP por PC (`client/customize.lua`) e aplicado
de novo automaticamente quando a HUD carrega.

## Integrando com outros scripts

**Sono / banho / estresse** (fome e sede ja vem do proprio QBX):

```lua
-- client
exports['mk-hud']:SetSleep(100)
exports['mk-hud']:AddHygiene(-30)
exports['mk-hud']:SetStress(0)

-- server, mirando um player especifico
exports['mk-hud']:SetPlayerSleep(targetSource, 100)
```

Sono e banho vem **desativados** por padrao (`Config.Needs` em
`shared/config.lua`) - dependem de script de cama/chuveiro pra fazer
sentido. Estresse vem ativado e decai sozinho.

**Radio** (statebag, pra scripts de radio com canais):

```lua
LocalPlayer.state:set('radioChannel', '104.3', true) -- mostra a frequencia
LocalPlayer.state:set('radioTalking', true, true)     -- fica laranja transmitindo
```

**Nitro**:

```lua
Entity(veiculo).state:set('nitroActive', true, true)
Entity(veiculo).state:set('nitroLevel', 80, true) -- 0-100
```

ou `exports['mk-hud']:SetNitro(true, 80)`.

**Cinto de seguranca**: a HUD so' *le* o estado (icone no velocimetro)
de um resource dedicado tipo o
[qbx_seatbelt](https://github.com/Qbox-project/qbx_seatbelt) via
`LocalPlayer.state.seatbelt`. O alarme sonoro de motor ligado sem
cinto (`client/seatbelt.lua`) e' proprio da HUD e nao depende de nada
externo.

**Itens que liberam radar/bussola** (`shared/config.lua`,
`client/items.lua`): `relogio_digital` (ou estar num veiculo) libera o
radar, `bussola` libera a bussola. Verificado via
`exports.ox_inventory:Search`.

## Limitacoes conhecidas

- O radar (minimapa) fica no lugar padrao do jogo - a HUD nao
  customiza posicao/tamanho dele (tentativas anteriores deixavam o
  radar cinza/quebrado). So' os outros paineis se organizam ao redor
  do espaco onde ele fica.
- Se uma mudanca de CSS/JS "nao pegar" pra quem ja estava conectado,
  peca pra reconectar (sair e entrar de novo, nao so' `restart`) - o
  FiveM as vezes nao sincroniza arquivo novo so' com restart do
  resource. Os links em `html/index.html` tem um `?v=N` que precisa
  subir a cada mudanca de `style.css`/`themes.css` pra forcar o cache.
- Sem acesso a um navegador real nesse ambiente de desenvolvimento pra
  testar visualmente o drag-and-drop - `html/app.js` tem um modo de
  teste (abra `html/index.html` direto num navegador) que alimenta a
  HUD com dados falsos animados pra conferir antes de subir pro
  servidor.
