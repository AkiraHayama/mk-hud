 fx_version 'cerulean'
game 'gta5'
lua54 'yes'

name 'mk-hud'
author 'MestreMakita'
version '1.0.0'
description 'HUD simples e customizavel (vida, colete, needs, radar, bussola, velocimetro)'

ui_page 'html/index.html'

files {
    'html/index.html',
    'html/style.css',
    'html/themes.css',
    'html/app.js',
    'html/images/*.svg',
}

shared_scripts {
    'shared/config.lua'
}

client_scripts {
    'client/state.lua',
    'client/needs.lua',
    'client/items.lua',
    'client/vehicle.lua',
    'client/vehicle_control.lua',
    'client/seatbelt.lua',
    'client/voice.lua',
    'client/main.lua',
    'client/customize.lua',
}

server_scripts {
    'server/main.lua'
}
