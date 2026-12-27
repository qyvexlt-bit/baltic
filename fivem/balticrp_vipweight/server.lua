-- Veikia su ox_inventory arba su standartiniu ESX inventoriumi.
local ESX = exports.es_extended:getSharedObject()

local KG = { elite = 35, legendary = 40 }
local VIP_TABLE = 'newday_f5_vip'
local boosted = {} -- [source] = pradinis svoris, kad pasibaigus VIP galėtume grąžinti

local function usingOx()
    return GetResourceState('ox_inventory') == 'started'
end

local function setWeight(src, xPlayer, value)
    if usingOx() then
        exports.ox_inventory:SetMaxWeight(src, value) -- gramais
    else
        xPlayer.setMaxWeight(value) -- ESX vienetais (kg)
    end
end

local function defaultWeight(xPlayer)
    if usingOx() then return GetConvarInt('inventory:weight', 30000) end
    return xPlayer.getMaxWeight and xPlayer.getMaxWeight() or xPlayer.maxWeight
end

local function refresh(xPlayer)
    local src = xPlayer.source
    local tier = MySQL.scalar.await(
        ('SELECT tier FROM `%s` WHERE identifier = ? AND expires > UNIX_TIMESTAMP() ORDER BY expires DESC LIMIT 1'):format(VIP_TABLE),
        { xPlayer.identifier })
    local kg = tier and KG[tier]
    if kg then
        boosted[src] = boosted[src] or defaultWeight(xPlayer)
        setWeight(src, xPlayer, usingOx() and kg * 1000 or kg)
    elseif boosted[src] then
        setWeight(src, xPlayer, boosted[src])
        boosted[src] = nil
    end
end

AddEventHandler('esx:playerLoaded', function(_, xPlayer)
    SetTimeout(3000, function() refresh(xPlayer) end) -- palaukiam, kol užsikraus inventorius
end)

AddEventHandler('esx:playerDropped', function(src) boosted[src] = nil end)
AddEventHandler('esx:playerLogout', function(src) boosted[src] = nil end)

-- kas 60 s: svetainėje nupirktas ar pasibaigęs VIP pritaikomas be perjungimo
CreateThread(function()
    while true do
        Wait(60000)
        for _, xPlayer in pairs(ESX.GetExtendedPlayers()) do
            refresh(xPlayer)
        end
    end
end)
