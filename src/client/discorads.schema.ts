import { endpoint } from '../core/http.client.js';
import { type Schema, schema } from '../core/schema.js';

/** Whether a key serves real ads or sandbox ads. */
export type ApplicationMode = 'live' | 'test';

/** The application an API key belongs to. */
export interface Application {
  id: string;
  name: string;
  mode: ApplicationMode;
}

const applicationSchema: Schema<Application> = schema.object({
  id: schema.string(),
  name: schema.string(),
  mode: schema.oneOf<ApplicationMode>(['live', 'test']),
});

/** The endpoints about the application behind the API key. */
export const discoradsEndpoints = {
  me: endpoint({
    method: 'GET',
    path: '/sdk/v1/me',
    input: schema.nothing(),
    output: applicationSchema,
    retry: true,
  }),
};
