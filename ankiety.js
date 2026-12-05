
const {
    Client,
    GatewayIntentBits,
    REST,
    Routes
} = require('discord.js');

const express = require('express');

const app = express();
const PORT = process.env.PORT || 10000;

app.get('/', (req, res) => {
    res.send('BIOMESBLOCKMC BOT ONLINE');
});

app.listen(PORT, () => {
    console.log(`HTTP server running on port ${PORT}`);
});

// DISCORD BOT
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

// REGISTER SLASH COMMANDS
async function registerCommands() {
    const rest = new REST({ version: '10' })
        .setToken(process.env.DISCORD_KEY);

    const applicationId = client.user.id;

    // Pobierz już zarejestrowane komendy
    const existingCommands = await rest.get(
        Routes.applicationCommands(applicationId)
    );

    // Dodaj lub zaktualizuj komendy ankiet
    const commandsMap = new Map(
        existingCommands.map(command => [command.name, command])
    );

    for (const command of ankiety.commands) {
        const data = command.toJSON();
        commandsMap.set(data.name, data);
    }

    await rest.put(
        Routes.applicationCommands(applicationId),
        {
            body: [...commandsMap.values()]
        }
    );

    console.log('Komendy slash zostały zarejestrowane!');
}

// READY
client.once('ready', async () => {
    console.log(`Bot zalogowany jako ${client.user.tag}`);
    console.log('BIOMESBLOCKMC BOT ONLINE');

    try {
        await registerCommands();
    } catch (error) {
        console.error('Błąd rejestracji komend:', error);
    }

    console.log('System weryfikacji: ZAŁADOWANY');
    console.log('System ankiet: ZAŁADOWANY');
});

// INTERACTIONS
client.on('interactionCreate', async interaction => {
    try {
        if (interaction.isChatInputCommand()) {
            const handled = await ankiety.handleInteraction(interaction);
            if (handled) return;
        }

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
if (!process.env.DISCORD_KEY) {
    console.error('Brak DISCORD_KEY w zmiennych środowiskowych!');
    process.exit(1);
}

client.login(process.env.DISCORD_KEY);
