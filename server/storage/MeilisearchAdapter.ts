import { MeiliSearch, Index } from "meilisearch";
import env from "@server/env";
import Logger from "@server/logging/Logger";

/**
 * Singleton Meilisearch client adapter for managing connections and indices.
 */
class MeilisearchAdapter {
  private client: MeiliSearch | null = null;
  private indices: Map<string, Index> = new Map();

  /**
   * Initialize the Meilisearch client and establish connection.
   */
  public async connect(): Promise<void> {
    if (!env.MEILISEARCH_ENABLED) {
      Logger.debug("Meilisearch plugin is disabled");
      return;
    }

    try {
      this.client = new MeiliSearch({
        host: env.MEILISEARCH_HOST,
        apiKey: env.MEILISEARCH_API_KEY,
      });

      // Test connection
      await this.client.health();
      Logger.info("Meilisearch connected successfully", {
        host: env.MEILISEARCH_HOST,
      });
    } catch (error) {
      Logger.error("Failed to connect to Meilisearch", error);
      this.client = null;
    }
  }

  /**
   * Get or create an index by name.
   *
   * @param name - The index name without prefix
   * @returns The Meilisearch index or null if unavailable
   */
  public async getIndex(name: string): Promise<Index | null> {
    if (!this.isAvailable) {
      return null;
    }

    const indexName = `${env.MEILISEARCH_INDEX_PREFIX}${name}`;

    if (this.indices.has(indexName)) {
      return this.indices.get(indexName)!;
    }

    try {
      const index = this.client!.index(indexName);
      this.indices.set(indexName, index);
      return index;
    } catch (error) {
      Logger.error(`Failed to get index ${indexName}`, error);
      return null;
    }
  }

  /**
   * Configure index settings (searchable attributes, filters, etc.).
   *
   * @param indexName - The index name without prefix
   * @param settings - Meilisearch index settings
   */
  public async configureIndex(
    indexName: string,
    settings: any
  ): Promise<void> {
    const index = await this.getIndex(indexName);
    if (!index) {
      return;
    }

    try {
      await index.updateSettings(settings);
      Logger.info(`Configured index settings for ${indexName}`);
    } catch (error) {
      Logger.error(`Failed to configure index ${indexName}`, error);
    }
  }

  /**
   * Check if Meilisearch is available and ready.
   */
  public get isAvailable(): boolean {
    return !!this.client && env.MEILISEARCH_ENABLED;
  }

  /**
   * Get the underlying Meilisearch client instance.
   */
  public get instance(): MeiliSearch | null {
    return this.client;
  }
}

export default new MeilisearchAdapter();
