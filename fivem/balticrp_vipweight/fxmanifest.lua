fx_version 'cerulean'
game 'gta5'

description 'BalticRP: VIP inventoriaus svoris (Elite 35 kg, Legenda 40 kg)'

server_scripts {
    '@oxmysql/lib/MySQL.lua',
    'server.lua'
}

dependencies { 'oxmysql', 'es_extended' }
