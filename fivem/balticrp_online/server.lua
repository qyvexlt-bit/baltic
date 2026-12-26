-- Kas 30 sekundžių įrašo žaidėjų skaičių į duombazę, iš kur jį skaito svetainė.
CreateThread(function()
    MySQL.query.await([[
        CREATE TABLE IF NOT EXISTS balticrp_server_status (
            id TINYINT NOT NULL PRIMARY KEY,
            players INT NOT NULL,
            max_players INT NOT NULL,
            updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
    ]])

    while true do
        MySQL.prepare.await([[
            INSERT INTO balticrp_server_status (id, players, max_players, updated_at)
            VALUES (1, ?, ?, NOW())
            ON DUPLICATE KEY UPDATE players = VALUES(players), max_players = VALUES(max_players), updated_at = NOW()
        ]], { GetNumPlayerIndices(), GetConvarInt('sv_maxclients', 48) })
        Wait(30000)
    end
end)
