import env from "@server/env";
import { Document, Event } from "@server/models";
import BaseProcessor from "@server/queues/processors/BaseProcessor";
import MeilisearchHelper from "../helpers/MeilisearchHelper";

/**
 * Processor that syncs documents to Meilisearch in real-time based on events.
 */
export default class MeilisearchSyncProcessor extends BaseProcessor {
  static applicableEvents = [
    "documents.create",
    "documents.publish",
    "documents.update",
    "documents.archive",
    "documents.unarchive",
    "documents.delete",
    "documents.restore",
  ];

  async perform(event: Event) {
    // Only sync if Meilisearch is enabled and using realtime strategy
    if (
      !env.MEILISEARCH_ENABLED ||
      env.MEILISEARCH_SYNC_STRATEGY !== "realtime"
    ) {
      return;
    }

    switch (event.name) {
      case "documents.create":
      case "documents.publish":
      case "documents.update":
      case "documents.restore":
      case "documents.unarchive": {
        // Index or update the document
        const document = await Document.findByPk(event.documentId);
        if (document && !document.deletedAt) {
          await MeilisearchHelper.indexDocument(document);
        }
        break;
      }

      case "documents.delete":
      case "documents.archive": {
        // Remove the document from the index
        if (event.documentId) {
          await MeilisearchHelper.removeDocument(event.documentId);
        }
        break;
      }
    }
  }
}
