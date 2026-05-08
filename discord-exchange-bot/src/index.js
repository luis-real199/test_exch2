const { Client, GatewayIntentBits, Collection, REST, Routes } = require('discord.js');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const config = require('../config/config');
const apiServer = require('./api/server');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.MessageContent,
  ],
});

client.commands = new Collection();

function loadCommands(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const commands = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      commands.push(...loadCommands(fullPath));
    } else if (entry.name.endsWith('.js')) {
      const command = require(fullPath);
      if (command.data && command.execute) {
        client.commands.set(command.data.name, command);
        commands.push(command.data.toJSON());
        console.log(`[CMD] Loaded: /${command.data.name}`);
      }
    }
  }

  return commands;
}

function loadEvents(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.endsWith('.js')) {
      const event = require(path.join(dir, entry.name));
      if (event.once) {
        client.once(event.name, (...args) => event.execute(...args));
      } else {
        client.on(event.name, (...args) => event.execute(...args));
      }
      console.log(`[EVT] Loaded: ${event.name}`);
    }
  }
}

async function registerSlashCommands(commands) {
  const rest = new REST({ version: '10' }).setToken(config.discord.token);
  try {
    console.log('[BOT] Registering slash commands...');
    if (config.discord.guildId) {
      await rest.put(
        Routes.applicationGuildCommands(config.discord.clientId, config.discord.guildId),
        { body: commands }
      );
    } else {
      await rest.put(Routes.applicationCommands(config.discord.clientId), { body: commands });
    }
    console.log('[BOT] Slash commands registered.');
  } catch (err) {
    console.error('[BOT] Failed to register commands:', err);
  }
}

async function start() {
  try {
    console.log('[DB] Connecting to MongoDB...');
    await mongoose.connect(config.mongo.uri);
    console.log('[DB] Connected to MongoDB.');

    const commandsDir = path.join(__dirname, 'commands');
    const eventsDir = path.join(__dirname, 'events');

    const commands = loadCommands(commandsDir);
    loadEvents(eventsDir);

    await registerSlashCommands(commands);

    await client.login(config.discord.token);

    apiServer.start(client);
  } catch (err) {
    console.error('[BOT] Startup failed:', err);
    process.exit(1);
  }
}

start();
