import type { Client } from 'discord.js';
import type { DiscorAdsClient, Result, Shards } from '../index.js';
import { handleInteraction } from './command/command.handler.js';
import { type CommandRegistration, registerCommand } from './command/command.registrar.js';
import { pollEndedAds, shardsOf } from './ended-ads.poller.js';

/** Options of `initialize`. */
export interface InitializeOptions {
  registerCommand?: boolean;
  onCommandRegistration?: (result: Result<CommandRegistration>) => void;
  removeEndedAds?: boolean;
  shards?: Shards;
}

/** Binds the SDK to a discord.js client: once it is ready, registers `/discorads` and deletes ended ads. */
export function initialize(
  discorads: DiscorAdsClient,
  client: Client,
  options: InitializeOptions = {},
): void {
  client.on('interactionCreate', (interaction) => {
    void handleInteraction(discorads, interaction);
  });
  const start = (ready: Client<true>) => {
    if (options.registerCommand !== false) {
      void registerCommand(ready.application).then((result) => {
        options.onCommandRegistration?.(result);
      });
    }
    if (options.removeEndedAds !== false) {
      pollEndedAds(discorads, ready, options.shards ?? shardsOf(ready));
    }
  };
  if (client.isReady()) {
    start(client);
    return;
  }
  client.once('clientReady', start);
}
