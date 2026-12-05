
const {
    SlashCommandBuilder,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    PermissionsBitField
} = require('discord.js');

const polls = new Map();

const commands = [
    new SlashCommandBuilder()
        .setName('ankieta')
        .setDescription('Utwórz nową ankietę')
        .addStringOption(option =>
            option.setName('pytanie')
                .setDescription('Pytanie ankiety')
                .setRequired(true)
                .setMaxLength(200))
        .addStringOption(option =>
            option.setName('odpowiedz1')
                .setDescription('Pierwsza odpowiedź')
                .setRequired(true)
                .setMaxLength(80))
        .addStringOption(option =>
            option.setName('odpowiedz2')
                .setDescription('Druga odpowiedź')
                .setRequired(true)
                .setMaxLength(80))
        .addStringOption(option =>
            option.setName('odpowiedz3')
                .setDescription('Trzecia odpowiedź')
                .setRequired(false)
                .setMaxLength(80))
        .addStringOption(option =>
            option.setName('odpowiedz4')
                .setDescription('Czwarta odpowiedź')
                .setRequired(false)
                .setMaxLength(80)),

    new SlashCommandBuilder()
        .setName('ankieta-info')
        .setDescription('Instrukcja korzystania z ankiet')
];

async function handleInteraction(interaction) {
    if (!interaction.isChatInputCommand()) return false;

    if (interaction.commandName === 'ankieta-info') {
        const embed = new EmbedBuilder()
            .setColor(0x9B59B6)
            .setTitle('📊 Ankiety BIOMESBLOCKMC')
            .setDescription(
                '**Jak stworzyć ankietę?**\n' +
                'Użyj komendy `/ankieta`.\n\n' +
                '**Dostępne argumenty:**\n' +
                '`pytanie` – treść pytania\n' +
                '`odpowiedz1` – pierwsza odpowiedź\n' +
                '`odpowiedz2` – druga odpowiedź\n' +
                '`odpowiedz3` – trzecia odpowiedź (opcjonalna)\n' +
                '`odpowiedz4` – czwarta odpowiedź (opcjonalna)\n\n' +
                '**Głosowanie:**\n' +
                'Kliknij przycisk z numerem odpowiedzi. Możesz zmienić głos w dowolnym momencie.'
            )
            .setFooter({ text: 'BIOMESBLOCKMC • System ankiet' });

        await interaction.reply({
            embeds: [embed],
            ephemeral: true
        });

        return true;
    }

    if (interaction.commandName === 'ankieta') {
        if (!interaction.memberPermissions?.has(PermissionsBitField.Flags.ManageMessages)) {
            await interaction.reply({
                content: '❌ Nie masz uprawnień do tworzenia ankiet!',
                ephemeral: true
            });
            return true;
        }

        const question = interaction.options.getString('pytanie');

        const answers = [1, 2, 3, 4]
            .map(i => interaction.options.getString(`odpowiedz${i}`))
            .filter(Boolean);

        const pollId = interaction.id;

        const embed = new EmbedBuilder()
            .setColor(0x9B59B6)
            .setTitle(`📊 ${question}`)
            .setDescription(
                answers.map((answer, i) =>
                    `**${i + 1}. ${answer}**\nGłosy: 0`
                ).join('\n\n')
            )
            .addFields({
                name: '👤 Autor ankiety',
                value: `<@${interaction.user.id}>`
            })
            .setFooter({
                text: 'BIOMESBLOCKMC • Wybierz odpowiedź poniżej'
            })
            .setTimestamp();

        const row = new ActionRowBuilder();

        answers.forEach((answer, i) => {
            row.addComponents(
                new ButtonBuilder()
                    .setCustomId(`poll_${pollId}_${i}`)
                    .setLabel(`${i + 1}`)
                    .setStyle(ButtonStyle.Secondary)
            );
        });

        const message = await interaction.reply({
            embeds: [embed],
            components: [row],
            fetchReply: true
        });

        polls.set(pollId, {
            messageId: message.id,
            channelId: interaction.channelId,
            question,
            answers,
            votes: new Map()
        });

        return true;
    }

    return false;
}

async function handleButton(interaction) {
    if (!interaction.isButton()) return false;

    const match = interaction.customId.match(/^poll_(\d+)_(\d+)$/);
    if (!match) return false;

    const [, pollId, indexString] = match;
    const poll = polls.get(pollId);

    if (!poll) {
        await interaction.reply({
            content: '❌ Ta ankieta nie jest już dostępna.',
            ephemeral: true
        });
        return true;
    }

    const index = Number(indexString);

    if (!Number.isInteger(index) || index < 0 || index >= poll.answers.length) {
        await interaction.reply({
            content: '❌ Nieprawidłowa odpowiedź.',
            ephemeral: true
        });
        return true;
    }

    poll.votes.set(interaction.user.id, index);

    const counts = poll.answers.map((_, i) =>
        [...poll.votes.values()].filter(v => v === i).length
    );

    const embed = new EmbedBuilder()
        .setColor(0x9B59B6)
        .setTitle(`📊 ${poll.question}`)
        .setDescription(
            poll.answers.map((answer, i) =>
                `**${i + 1}. ${answer}**\nGłosy: ${counts[i]}`
            ).join('\n\n')
        )
        .addFields({
            name: '👥 Łączna liczba głosów',
            value: String(poll.votes.size)
        })
        .setFooter({
            text: 'BIOMESBLOCKMC • Możesz zmienić swój głos'
        });

    await interaction.update({ embeds: [embed] });

    return true;
}

module.exports = {
    commands,
    handleInteraction,
    handleButton
};
