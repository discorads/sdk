import { Endpoint } from '../../core/http/endpoint.js';
import { type Schema, schema } from '../../core/schema/schema.js';
import type { Tag } from './tag.interface.js';

/** A topic as the API returns it. */
export const tagSchema: Schema<Tag> = schema.object({
  id: schema.string(),
  name: schema.string(),
});

/** The endpoints about topics. */
export const tagEndpoints = {
  list: new Endpoint({
    method: 'GET',
    path: '/sdk/v1/tags',
    input: schema.nothing(),
    output: schema.object({ data: schema.array(tagSchema) }),
    retry: true,
  }),
};
