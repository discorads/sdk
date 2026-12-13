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

/** A topic a server administrator can pick to describe the audience. */
export interface Tag {
  id: string;
  name: string;
}

const applicationSchema: Schema<Application> = schema.object({
  id: schema.string(),
  name: schema.string(),
  mode: schema.oneOf<ApplicationMode>(['live', 'test']),
});

const tagSchema: Schema<Tag> = schema.object({
  id: schema.string(),
  name: schema.string(),
});

/** The endpoints about the application behind the API key and what it can choose from. */
export const discoradsEndpoints = {
  me: endpoint({
    method: 'GET',
    path: '/sdk/v1/me',
    input: schema.nothing(),
    output: applicationSchema,
    retry: true,
  }),
  tags: endpoint({
    method: 'GET',
    path: '/sdk/v1/tags',
    input: schema.nothing(),
    output: schema.object({ data: schema.array(tagSchema) }),
    retry: true,
  }),
};
