export interface DiscorAdsOptions {
  /** Custom base URL for self-hosted instances */
  baseUrl?: string;
  /** Request timeout in milliseconds (default: 5000) */
  timeout?: number;
}

export interface AdEmbed {
  color?: number;
  title?: string;
  description?: string;
  url?: string;
  author?: {
    name: string;
    icon_url?: string;
    url?: string;
  };
  fields?: Array<{
    name: string;
    value: string;
    inline?: boolean;
  }>;
  image?: { url: string };
  thumbnail?: { url: string };
  footer?: {
    text: string;
    icon_url?: string;
  };
  timestamp?: string;
}

export interface AdComponent {
  type: number;
  components?: Array<{
    type: number;
    style?: number;
    label?: string;
    url?: string;
    emoji?: { name: string; id?: string };
  }>;
}

export interface InjectResult {
  embeds: any[];
  components: any[];
}

export interface ServedAd {
  embed: AdEmbed;
  components: AdComponent[];
  publisherImpressionId: string;
  expiresAt: string;
}

export interface InjectApiResponse {
  ad: ServedAd | null;
}
