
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
                .setMaxLength(200)
        )
        .addStringOption(option =>
            option.setName('odpowiedz1')
                .setDescription('Pierwsza odpowiedź')
                .setRequired(true)
                .setMaxLength(80)
        )
        .addStringOption(option =>
            option.setName('odpowiedz2')
                .setDescription('Druga odpowiedź')
                .setRequired(true)
                .setMaxLength(80)
        )
        .addStringOption(option =>
            option.setName('odpowiedz3')
                .setDescription('Trzecia odpowiedź (opcjonalna)')
                .setRequired(false)
                .setMaxLength(80)
        )
        .addStringOption(option =>
            option.setName('odpowiedz4')
                .setDescription('Czwarta odpowiedź (opcjonalna)')
                .setRequired(false)
                .setMaxLength(80)
        ),

    new SlashCommandBuilder()
        .setName('ankieta-info')
        .setDescription('Wyświetla instrukcję korzystania z ankiet')
];

async function handleInteraction(interaction) {
    if (!interaction.isChatInputCommand()) return false;

    if (interaction.commandName === 'ankieta-info') {
        const embed = new EmbedBuilder()
            .setColor(0x9B59B6)
            .setTitle('📊 System ankiet — BIOMESBLOCKMC')
            .setDescription(
                '**Jak stworzyć ankietę?**\n\n' +
                'Użyj komendy `/ankieta` i uzupełnij wymagane argumenty.\n\n' +
                '**Dostępne argumenty:**\n' +
                '• `pytanie` – treść pytania\n' +
                '• `odpowiedz1` – pierwsza odpowiedź\n' +
                '• `odpowiedz2` – druga odpowiedź\n' +
                '• `odpowiedz3` – trzecia odpowiedź (opcjonalna)\n' +
                '• `odpowiedz4` – czwarta odpowiedź (opcjonalna)\n\n' +
                '**Jak głosować?**\n' +
                'Kliknij przycisk z wybraną odpowiedzią. ' +
                'Możesz zmienić swój głos, klikając inny przycisk.\n\n' +
                '**Informacje:**\n' +
                '• Każdy użytkownik może mieć jeden głos.\n' +
                '• Wyniki aktualizują się automatycznie.\n' +
                '• Ankiety są tworzone na kanale, na którym użyto komendy.'
            )
            .setFooter({ text: 'BIOMESBLOCKMC • Ankiety' });

        await interaction.reply({ embeds: [embed], ephemeral: true });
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
        const answers = [
            interaction.options.getString('odpowiedz1'),
            interaction.options.getString('odpowiedz2'),
            interaction.options.getString('odpowiedz3'),
            interaction.options.getString('odpowiedz4')
        ].filter(Boolean);

        const pollId = `${interaction.id}`;
        const votes = new Map();

        const embed = new EmbedBuilder()
            .setColor(0x9B59B6)
            .setTitle('📊 ' + question)
            .setDescription(
                answers.map((answer, i) =>
                    `**${i + 1}. ${answer}**\nGłosy: 0`
                ).join('\n\n')
            )
            .addFields({
                name: '👤 Autor ankiety',
                value: `<@${interaction.user.id}>`,
                inline: true
            })
            .setFooter({ text: 'BIOMESBLOCKMC • Kliknij odpowiedź, aby zagłosować' })
            .setTimestamp();

        const rows = [];

        for (let i = 0; i < answers.length; i += 4) {
            const row = new ActionRowBuilder();

            answers.slice(i, i + 4).forEach((answer, index) => {
                const answerIndex = i + index;

                row.addComponents(
                    new ButtonBuilder()
                        .setCustomId(`poll_${pollId}_${answerIndex}`)
                        .setLabel(`${answerIndex + 1}`)
                        .setStyle(ButtonStyle.Secondary)
                );
            });

            rows.push(row);
        }

        const message = await interaction.reply({
            embeds: [embed],
            components: rows,
            fetchReply: true
        });

        polls.set(pollId, {
            messageId: message.id,
            channelId: interaction.channelId,
            question,
            answers,
            votes
        });

        return true;
    }

    return false;
}

async function handleButton(interaction) {
    if (!interaction.isButton()) return false;

    const match = interaction.customId.match(/^poll_(\d+)_(\d+)$/);
    if (!match) return false;

    const [, pollId, answerIndexString] = match;
    const poll = polls.get(pollId);

    if (!poll) {
        await interaction.reply({
            content: '❌ Ta ankieta nie jest już dostępna.',
            ephemeral: true
        });
        return true;
    }

    const answerIndex = Number(answerIndexString);

    if (!poll.answers[answerIndex]) {
        await interaction.reply({
            content: '❌ Nieprawidłowa odpowiedź.',
            ephemeral: true
        });
        return true;
    }

    poll.votes.set(interaction.user.id, answerIndex);

    const counts = poll.answers.map((_, i) =>
        [...poll.votes.values()].filter(vote => vote === i).length
    );

    const embed = new EmbedBuilder()
        .setColor(0x9B59B6)
        .setTitle('📊 ' + poll.question)
        .setDescription(
            poll.answers.map((answer, i) =>
                `**${i + 1}. ${answer}**\nGłosy: ${counts[i]}`
            ).join('\n\n')
        )
        .addFields({
            name: '👥 Łączna liczba głosów',
            value: String(poll.votes.size),
            inline: true
        })
        .setFooter({ text: 'BIOMESBLOCKMC • Kliknij odpowiedź, aby zmienić głos' });

    await interaction.update({ embeds: [embed] });
    return true;
}

module.exports = {
    commands,
    handleInteraction,
    handleButton
};
