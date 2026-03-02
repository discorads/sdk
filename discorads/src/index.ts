import type { DiscorAdsOptions, InjectApiResponse, InjectResult } from './types';

export { DiscorAdsOptions, InjectResult } from './types';

const DEFAULT_BASE_URL = 'https://api.discorads.com';
const DEFAULT_TIMEOUT = 5000;

export class DiscorAds {
  private readonly token: string;
  private readonly baseUrl: string;
  private readonly timeout: number;

  constructor(token: string, baseUrl?: string, options?: DiscorAdsOptions) {
    if (!token) {
      throw new Error('[DiscorAds] A publisher token is required.');
    }

    this.token = token;
    this.baseUrl = (baseUrl ?? options?.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, '');
    this.timeout = options?.timeout ?? DEFAULT_TIMEOUT;
  }

  /**
   * Inject an ad alongside your original embed.
   *
   * Usage:
   * ```ts
   * const { embeds, components } = await ads.inject(myEmbed);
   * await interaction.reply({ embeds, components });
   * ```
   *
   * If no ad is available or an error occurs, your original embed is returned unchanged.
   */
  async inject(
    embed: any,
    options?: { components?: any[] },
  ): Promise<InjectResult> {
    const originalEmbeds = Array.isArray(embed) ? embed : [embed];
    const originalComponents = options?.components ?? [];

    const fallback: InjectResult = {
      embeds: originalEmbeds,
      components: originalComponents,
    };

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(`${this.baseUrl}/publisher-api/inject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.token}`,
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        return fallback;
      }

      const data: InjectApiResponse = await response.json();

      if (!data.ad) {
        return fallback;
      }

      // Fire-and-forget impression reporting for CPM billing
      this.reportImpression(data.ad.publisherImpressionId).catch(() => {});

      return {
        embeds: [...originalEmbeds, data.ad.embed],
        components: [...originalComponents, ...data.ad.components],
      };
    } catch {
      // Fail silently — never break the host bot
      return fallback;
    }
  }

  /**
   * Report that an ad impression was displayed (used internally for CPM billing).
   */
  private async reportImpression(publisherImpressionId: string): Promise<void> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      await fetch(`${this.baseUrl}/publisher-api/impression`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.token}`,
        },
        body: JSON.stringify({ publisherImpressionId }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
    } catch {
      // Silently ignore — impression billing is best-effort
    }
  }
}
