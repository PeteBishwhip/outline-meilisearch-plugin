import { SearchParams } from "meilisearch";
import { StatusFilter } from "@shared/types";
import { Document, Collection, User } from "@server/models";
import Logger from "@server/logging/Logger";
import MeilisearchAdapter from "../storage/MeilisearchAdapter";

type SearchOptions = {
  /** The natural language question to search for */
  question: string;
  /** Filter by collection ID */
  collectionId?: string;
  /** Filter by specific document IDs */
  documentIds?: string[];
  /** Filter by document status */
  statusFilter?: StatusFilter[];
  /** Maximum number of results */
  limit?: number;
  /** Pagination offset */
  offset?: number;
};

type SearchResult = {
  /** The document */
  document: Document;
  /** Relevance score (0-1) */
  score: number;
  /** Relevant excerpt from the document */
  excerpt: string;
};

/**
 * Helper class for Meilisearch operations on documents.
 */
export default class MeilisearchHelper {
  private static readonly INDEX_NAME = "documents";

  /**
   * Initialize the documents index with appropriate settings.
   */
  public static async initialize(): Promise<void> {
    await MeilisearchAdapter.configureIndex(this.INDEX_NAME, {
      searchableAttributes: ["title", "text", "collectionName"],
      filterableAttributes: [
        "teamId",
        "collectionId",
        "userId",
        "status",
        "createdAt",
        "updatedAt",
      ],
      sortableAttributes: ["createdAt", "updatedAt", "title"],
      rankingRules: [
        "words",
        "typo",
        "proximity",
        "attribute",
        "sort",
        "exactness",
      ],
      typoTolerance: {
        enabled: true,
        minWordSizeForTypos: {
          oneTypo: 5,
          twoTypos: 9,
        },
      },
    });
  }

  /**
   * Index a document in Meilisearch.
   *
   * @param document - The document to index
   */
  public static async indexDocument(document: Document): Promise<void> {
    if (!MeilisearchAdapter.isAvailable) {
      return;
    }

    const index = await MeilisearchAdapter.getIndex(this.INDEX_NAME);
    if (!index) {
      return;
    }

    try {
      const collection = await document.$get("collection");

      await index.addDocuments(
        [
          {
            id: document.id,
            title: document.title,
            text: document.text,
            teamId: document.teamId,
            collectionId: document.collectionId,
            collectionName: collection?.name || "",
            userId: document.createdById,
            status: this.getStatus(document),
            createdAt: document.createdAt.getTime(),
            updatedAt: document.updatedAt.getTime(),
          },
        ],
        { primaryKey: "id" }
      );

      Logger.debug(`Indexed document ${document.id} in Meilisearch`);
    } catch (error) {
      Logger.error(`Failed to index document ${document.id}`, error);
    }
  }

  /**
   * Remove a document from the Meilisearch index.
   *
   * @param documentId - The document ID to remove
   */
  public static async removeDocument(documentId: string): Promise<void> {
    if (!MeilisearchAdapter.isAvailable) {
      return;
    }

    const index = await MeilisearchAdapter.getIndex(this.INDEX_NAME);
    if (!index) {
      return;
    }

    try {
      await index.deleteDocument(documentId);
      Logger.debug(`Removed document ${documentId} from Meilisearch`);
    } catch (error) {
      Logger.error(`Failed to remove document ${documentId}`, error);
    }
  }

  /**
   * Search documents to answer a natural language question.
   *
   * @param user - The user performing the search
   * @param options - Search options
   * @returns Search results with documents and metadata
   */
  public static async search(
    user: User,
    options: SearchOptions
  ): Promise<{ results: SearchResult[]; total: number }> {
    if (!MeilisearchAdapter.isAvailable) {
      throw new Error("Meilisearch is not available");
    }

    const index = await MeilisearchAdapter.getIndex(this.INDEX_NAME);
    if (!index) {
      throw new Error("Failed to get Meilisearch index");
    }

    const { question, limit = 10, offset = 0 } = options;

    // Build filters
    const filters: string[] = [`teamId = ${user.teamId}`];

    if (options.collectionId) {
      filters.push(`collectionId = ${options.collectionId}`);
    }

    if (options.documentIds && options.documentIds.length > 0) {
      const docFilter = options.documentIds
        .map((id) => `id = ${id}`)
        .join(" OR ");
      filters.push(`(${docFilter})`);
    }

    if (options.statusFilter && options.statusFilter.length > 0) {
      const statusFilter = options.statusFilter
        .map((status) => `status = ${status}`)
        .join(" OR ");
      filters.push(`(${statusFilter})`);
    }

    const searchParams: SearchParams = {
      filter: filters.join(" AND "),
      limit,
      offset,
      showMatchesPosition: true,
      attributesToRetrieve: ["id", "title", "text"],
      attributesToCrop: ["text"],
      cropLength: 200,
      attributesToHighlight: ["title", "text"],
    };

    try {
      const searchResults = await index.search(question, searchParams);

      // Load full documents with associations
      const documentIds = searchResults.hits.map((hit: any) => hit.id);
      const documents = await Document.findAll({
        where: { id: documentIds },
        include: [{ model: Collection, as: "collection" }],
      });

      // Map results maintaining order from Meilisearch
      const results: SearchResult[] = searchResults.hits
        .map((hit: any) => {
          const document = documents.find((d) => d.id === hit.id);
          if (!document) {
            return null;
          }

          return {
            document,
            score: hit._rankingScore || 0,
            excerpt: hit._formatted?.text || hit.text?.substring(0, 200) || "",
          };
        })
        .filter(Boolean) as SearchResult[];

      return {
        results,
        total: searchResults.estimatedTotalHits || 0,
      };
    } catch (error) {
      Logger.error("Meilisearch search failed", error);
      throw error;
    }
  }

  /**
   * Get document status for filtering.
   *
   * @param document - The document
   * @returns The status as a string
   */
  private static getStatus(document: Document): string {
    if (document.deletedAt) {
      return StatusFilter.Deleted;
    }
    if (document.archivedAt) {
      return StatusFilter.Archived;
    }
    if (!document.publishedAt) {
      return StatusFilter.Draft;
    }
    return StatusFilter.Published;
  }
}
