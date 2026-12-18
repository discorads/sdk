import type { APIApplicationCommand, ClientApplication } from 'discord.js';
import { failFrom, ok, type Result } from '../../core/result.js';
import { COMMAND_NAME, discoradsCommand } from './command.definition.js';

const DEFINITION = discoradsCommand as unknown as APIApplicationCommand;

/** What registering `/discorads` did: created it, replaced an older version, or left it as is. */
export type CommandRegistration = 'created' | 'updated' | 'unchanged';

/** Registers `/discorads` as a global command of the application, writing only when it differs. */
export async function registerCommand(
  application: ClientApplication,
): Promise<Result<CommandRegistration>> {
  try {
    const commands = await application.commands.fetch({ withLocalizations: true });
    const registered = [...commands.values()].find((command) => command.name === COMMAND_NAME);
    if (registered?.equals(DEFINITION)) {
      return ok('unchanged');
    }
    await application.commands.create(discoradsCommand);
    return ok(registered ? 'updated' : 'created');
  } catch (error) {
    return failFrom('REGISTRATION_FAILED', 'Discord refused to register /discorads', error);
  }
}
