import { Endpoint } from '../../core/http/endpoint.js';
import { type Schema, schema } from '../../core/schema/schema.js';
import type { Application } from './application.interface.js';

/** An application as the API returns it. */
export const applicationSchema: Schema<Application> = schema.object({
  id: schema.string(),
  name: schema.string(),
  mode: schema.oneOf(['live', 'test']),
});

/** The endpoints about the application behind the API key. */
export const applicationEndpoints = {
  read: new Endpoint({
    method: 'GET',
    path: '/sdk/v1/me',
    input: schema.nothing(),
    output: applicationSchema,
    retry: true,
  }),
};
