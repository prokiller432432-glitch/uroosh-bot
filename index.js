const { 
  Client, 
  GatewayIntentBits, 
  PermissionsBitField, 
  ChannelType, 
  ActionRowBuilder, 
  ButtonBuilder, 
  ButtonStyle,
  EmbedBuilder
} = require('discord.js');

const fs = require('fs');
const axios = require('axios');
const config = require('./config.json');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers
  ]
});

let tickets = require('./data/tickets.json');
let activeTickets = require('./data/activeTickets.json');
let links = require('./data/links.json');

client.once('ready', () => {
  console.log("Uroosh Elite System Online");
});

// PANEL COMMAND
client.on('messageCreate', async message => {
  if (message.author.bot) return;

  if (!config.prefixes.some(p => message.content.startsWith(p))) return;

  const args = message.content.slice(1).trim().split(/ +/);
  const cmd = args.shift().toLowerCase();

  if (cmd === 'panel') {
    const embed = new EmbedBuilder()
      .setTitle('Support Tickets')
      .setDescription('Choose a category');

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('bug').setLabel('Bug').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId('appeal').setLabel('Appeal').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId('report').setLabel('Report').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId('other').setLabel('Other').setStyle(ButtonStyle.Secondary)
    );

    message.channel.send({ embeds: [embed], components: [row] });
  }
});

// TICKET SYSTEM
client.on('interactionCreate', async interaction => {
  if (!interaction.isButton()) return;

  const userId = interaction.user.id;

  if (activeTickets[userId]) {
    return interaction.reply({ content: "You already have a ticket.", ephemeral: true });
  }

  const type = interaction.customId;

  tickets.count++;
  fs.writeFileSync('./data/tickets.json', JSON.stringify(tickets, null, 2));

  const channel = await interaction.guild.channels.create({
    name: `${type}-${tickets.count}`,
    type: ChannelType.GuildText,
    permissionOverwrites: [
      {
        id: interaction.guild.id,
        deny: [PermissionsBitField.Flags.ViewChannel]
      },
      {
        id: interaction.user.id,
        allow: [PermissionsBitField.Flags.ViewChannel]
      }
    ]
  });

  activeTickets[userId] = channel.id;
  fs.writeFileSync('./data/activeTickets.json', JSON.stringify(activeTickets, null, 2));

  const embed = new EmbedBuilder()
    .setTitle(`Ticket: ${type}`)
    .setDescription("Answer:\n1. Username\n2. Issue\n3. Offender");

  const closeBtn = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('close_ticket')
      .setLabel('Close Ticket')
      .setStyle(ButtonStyle.Danger)
  );

  channel.send({
    content: `<@${interaction.user.id}>`,
    embeds: [embed],
    components: [closeBtn]
  });

  interaction.reply({ content: `Ticket created: ${channel}`, ephemeral: true });
});

// CLOSE TICKET
client.on('interactionCreate', async interaction => {
  if (!interaction.isButton()) return;

  if (interaction.customId === 'close_ticket') {
    delete activeTickets[interaction.user.id];
    fs.writeFileSync('./data/activeTickets.json', JSON.stringify(activeTickets, null, 2));

    interaction.channel.send("Closing...");
    setTimeout(() => interaction.channel.delete(), 2000);
  }
});

client.login(config.token);