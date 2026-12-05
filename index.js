
const {
    Client,
    GatewayIntentBits,
    REST,
    Routes
} = require('discord.js');

const express = require('express');

console.log('--- Ładowanie modułów BIOMESBLOCKMC ---');

// HTTP SERVER (RENDER)
const app = express();
const PORT = process.env.PORT || 10000;

app.get('/', (req, res) => {
    res.send('BIOMESBLOCKMC BOT ONLINE');
});

app.listen(PORT, () => {
    console.log(`[System] Serwer HTTP uruchomiony na porcie ${PORT}`);
});

// DISCORD CLIENT
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildPresences
    ]
});

// MODULES
const ankiety = require('./ankiety');
require('./weryfikacja')(client);

console.log('Załadowano moduł: weryfikacja.js');
console.log('Załadowano moduł: ankiety.js');

// TOKEN
const TOKEN = process.env.DISCORD_KEY;

if (!TOKEN) {
    console.error('Brak DISCORD_KEY w zmiennych środowiskowych!');
    process.exit(1);
}

// REGISTER SLASH COMMANDS
async function registerCommands() {
    const rest = new REST({ version: '10' }).setToken(TOKEN);

    const applicationId = client.user.id;

    // Pobierz dotychczasowe komendy
    const existingCommands = await rest.get(
        Routes.applicationCommands(applicationId)
    );

    const commandsMap = new Map(
        existingCommands.map(command => [command.name, command])
    );

    // Dodaj komendy ankiet
    for (const command of ankiety.commands) {
        const data = command.toJSON();
        commandsMap.set(data.name, data);
    }

    // Zapisz komendy bez usuwania pozostałych
    await rest.put(
        Routes.applicationCommands(applicationId),
        {
            body: [...commandsMap.values()]
        }
    );

    console.log('Komendy slash zostały zarejestrowane!');
}

// BOT READY
client.once('ready', async () => {
    console.log(`Połączono z Discordem! Zalogowano jako: ${client.user.tag}`);
    console.log('BIOMESBLOCKMC BOT ONLINE');

    try {
        await registerCommands();
    } catch (error) {
        console.error('Błąd rejestracji komend:', error);
    }

    console.log('System weryfikacji: ZAŁADOWANY');
    console.log('System ankiet: ZAŁADOWANY');
});

// INTERACTION HANDLER
client.on('interactionCreate', async interaction => {
    try {
        // SLASH COMMANDS
        if (interaction.isChatInputCommand()) {
            const handled = await ankiety.handleInteraction(interaction);

            if (handled) return;
        }

        // POLL BUTTONS
        if (interaction.isButton()) {
            const handled = await ankiety.handleButton(interaction);

            if (handled) return;
        }

    } catch (error) {
        console.error('Błąd obsługi interakcji:', error);

        if (!interaction.replied && !interaction.deferred) {
            await interaction.reply({
                content: '❌ Wystąpił błąd podczas wykonywania tej akcji.',
                ephemeral: true
            }).catch(() => {});
        }
    }
});

// LOGIN
client.login(TOKEN).catch(error => {
    console.error('Błąd logowania bota:', error);
});
