const {
  Client,
  GatewayIntentBits,
  Partials,
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ChannelType,
  PermissionsBitField,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle
} = require("discord.js");

require("dotenv").config();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ],
  partials: [Partials.Channel]
});

// Role IDs
const STAFF_ROLE_ID = "1448353420846174224";
const MEMBER_ROLE_ID = "1448353420846174225";

client.once("ready", () => {
  console.log(`? Logged in as ${client.user.tag}`);
});

/* ================= HELPERS ================= */
function input(id, label, style, placeholder = null) {
  const field = new TextInputBuilder().setCustomId(id).setLabel(label).setStyle(style).setRequired(true);
  if (placeholder) field.setPlaceholder(placeholder);
  return new ActionRowBuilder().addComponents(field);
}

/* ================= TICKET PANEL ================= */
client.on("messageCreate", async (message) => {
  if (message.content !== "tp") return;
  if (!message.member.permissions.has(PermissionsBitField.Flags.Administrator)) return;

  const embed = new EmbedBuilder()
    .setColor("#8403fc")
    .setDescription(
      "# **OmnivoidMC Support**\n\n" +
      "> **To open a ticket, please select the option which best matches the type of support you require.**\n\n" +
      "> **Don't open ticket for fun or opening multiple tickets on same topic leads to punishment!**\n\n" +
      "**Note:**\n*We do not work 24/7. Please be patient whilst awaiting a response.*\n\n"
    )
    .setImage("https://i.postimg.cc/dtF5TVzN/omnivoidmc-support-banner-cropped.jpg");

  const menu = new StringSelectMenuBuilder()
    .setCustomId("ticket_menu")
    .setPlaceholder("How can we help you?")
    .addOptions([
      { label: "General Support", value: "General Support", emoji: { id: "1448601006790283395" } },
      { label: "Player Report", value: "Player Report", emoji: { id: "1448602759195656194" } },
      { label: "Bug Report", value: "Bug Report", emoji: { id: "1448598684131524772" } },
      { label: "Appeal", value: "Appeal", emoji: { id: "1448602755940749416" } },
      { label: "Staff Report", value: "Staff Report", emoji: { id: "1448598660148625519" } }
    ]);

  message.channel.send({
    embeds: [embed],
    components: [new ActionRowBuilder().addComponents(menu)]
  });
});

/* ================= INTERACTION HANDLER ================= */
client.on("interactionCreate", async (interaction) => {
  
  if (interaction.isStringSelectMenu() && interaction.customId === "ticket_menu") {
    let modal;
    switch (interaction.values[0]) {
      case "General Support":
        modal = new ModalBuilder().setCustomId("general_support_modal").setTitle("General Support").addComponents(
          input("ign", "What is your IGN?", TextInputStyle.Short, "Example: RoseEditz"),
          input("server", "Which server does this ticket involve?", TextInputStyle.Short),
          input("issue", "Please describe your issue.", TextInputStyle.Paragraph)
        );
        break;
      case "Player Report":
        modal = new ModalBuilder().setCustomId("player_report_modal").setTitle("Player Report").addComponents(
          input("reported_user", "What is the username you are reporting?", TextInputStyle.Short),
          input("server", "On which server did the offense take place?", TextInputStyle.Short),
          input("details", "Please describe what happened in detail.", TextInputStyle.Paragraph)
        );
        break;
      case "Bug Report":
        modal = new ModalBuilder().setCustomId("bug_report_modal").setTitle("Bug Report").addComponents(
          input("ign", "What is your ingame name?", TextInputStyle.Short),
          input("server", "Which server is affected by this bug?", TextInputStyle.Short),
          input("issue", "Please describe the issue.", TextInputStyle.Paragraph)
        );
        break;
      case "Appeal":
        modal = new ModalBuilder().setCustomId("appeal_modal").setTitle("Appeal").addComponents(
          input("ign", "What is your IGN?", TextInputStyle.Short),
          input("punishment", "What was your punishment reason?", TextInputStyle.Paragraph),
          input("reason", "Why do you believe you should be unbanned?", TextInputStyle.Paragraph)
        );
        break;
      case "Staff Report":
        modal = new ModalBuilder().setCustomId("staff_report_modal").setTitle("Staff Report").addComponents(
          input("reported_user", "What is the username you are reporting?", TextInputStyle.Short),
          input("server", "On which server did the offense take place?", TextInputStyle.Short),
          input("details", "Please describe what happened in detail.", TextInputStyle.Paragraph)
        );
        break;
    }
    if (modal) await interaction.showModal(modal);
  }

  if (interaction.isModalSubmit()) {
    if (interaction.customId.endsWith("_modal")) {
      const ticketTitle = interaction.customId.replace('_modal', '').split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      const channelPrefix = interaction.customId.split('_')[0];

      let embed = new EmbedBuilder()
        .setColor("#8403fc")
        .setTitle(ticketTitle)
        .setTimestamp()
        .setFooter({ text: `Ticket for ${interaction.user.tag}` });

      interaction.fields.fields.forEach(field => {
        embed.addFields({ name: field.customId.toUpperCase(), value: field.value });
      });

      const channel = await interaction.guild.channels.create({
        name: `${channelPrefix}-${interaction.user.username}`,
        type: ChannelType.GuildText,
        parent: process.env.TICKET_CATEGORY_ID,
        topic: interaction.user.id,
        permissionOverwrites: [
          { id: interaction.guild.id, deny: [PermissionsBitField.Flags.ViewChannel] },
          { id: interaction.user.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.ReadMessageHistory] },
          { id: STAFF_ROLE_ID, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.ReadMessageHistory] }
        ]
      });

      const buttons = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("ticket_close").setLabel("Close").setStyle(ButtonStyle.Danger)
      );

      await channel.send({ 
        content: `Welcome <@${interaction.user.id}>! Staff will assist you shortly. <@&${STAFF_ROLE_ID}>`, 
        embeds: [embed], 
        components: [buttons] 
      });

      await interaction.reply({
        embeds: [new EmbedBuilder().setColor("#8403fc").setTitle("Ticket Created").setDescription(`Opened a new ticket: ${channel}`).setTimestamp()],
        ephemeral: true
      });
    }
  }

  if (interaction.isButton()) {
    if (interaction.customId === "ticket_close") {
      // Logic: Sirf Staff Team role wala hi close kar sakta hai
      const hasStaffRole = interaction.member.roles.cache.has(STAFF_ROLE_ID);
      const isAdmin = interaction.member.permissions.has(PermissionsBitField.Flags.Administrator);

      if (!hasStaffRole && !isAdmin) {
        // Professional No Perm Message for Members
        const noPermEmbed = new EmbedBuilder()
          .setColor("#ff3333")
          .setAuthor({ name: "OmnivoidMC | Access Denied", iconURL: "https://cdn-icons-png.flaticon.com/512/564/564619.png" })
          .setDescription("### No Permission\nAs a **Member**, you are not authorized to close this ticket. Only the **Staff Team** can perform this action.")
          .setFooter({ text: "Security System" });

        return interaction.reply({ embeds: [noPermEmbed], ephemeral: true });
      }
      
      // If Staff: Close the ticket
      await interaction.reply({ content: "This ticket has been marked as Resolved and is now being closed. Thank you for contacting **OmnivoidMC Support**. If you have further questions, feel free to open a new ticket." });
      setTimeout(() => interaction.channel.delete().catch(() => {}), 3000);
    }
  }
});

client.login(process.env.TOKEN);