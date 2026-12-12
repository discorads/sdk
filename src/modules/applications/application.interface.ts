/** Whether a key serves real ads or sandbox ads. */
export type ApplicationMode = 'live' | 'test';

/** The application an API key belongs to. */
export interface Application {
  id: string;
  name: string;
  mode: ApplicationMode;
}
