import type { Client } from 'discord.js';
import type { DiscorAdsClient, Result } from '../index.js';
import { handleInteraction } from './command/command.handler.js';
import { type CommandRegistration, registerCommand } from './command/command.registrar.js';

/** Options of `initialize`. */
export interface InitializeOptions {
  registerCommand?: boolean;
  onCommandRegistration?: (result: Result<CommandRegistration>) => void;
}

/** Binds the SDK to a discord.js client: registers `/discorads` once it is ready, and answers it. */
export function initialize(
  discorads: DiscorAdsClient,
  client: Client,
  options: InitializeOptions = {},
): void {
  client.on('interactionCreate', (interaction) => {
    void handleInteraction(discorads, interaction);
  });
  if (options.registerCommand === false) {
    return;
  }
  const register = async (ready: Client<true>) => {
    const result = await registerCommand(ready.application);
    options.onCommandRegistration?.(result);
  };
  if (client.isReady()) {
    void register(client);
    return;
  }
  client.once('clientReady', (ready) => {
    void register(ready);
  });
}
