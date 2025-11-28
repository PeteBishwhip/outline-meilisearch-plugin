import { addHours } from "date-fns";
import { Op } from "sequelize";
import env from "@server/env";
import Logger from "@server/logging/Logger";
import { Document } from "@server/models";
import { Task, TaskPriority } from "@server/queues/tasks/BaseTask";
import MeilisearchAdapter from "../storage/MeilisearchAdapter";
import MeilisearchHelper from "../helpers/MeilisearchHelper";

/**
 * Background task that syncs documents to Meilisearch in batches.
 * Only runs if batch sync strategy is enabled.
 */
export default class MeilisearchBulkSyncTask extends Task {
  /**
   * Cron schedule - runs every N minutes based on MEILISEARCH_SYNC_INTERVAL.
   * Only enabled if Meilisearch is enabled and using batch strategy.
   */
  static cron =
    env.MEILISEARCH_ENABLED && env.MEILISEARCH_SYNC_STRATEGY === "batch"
      ? `*/${env.MEILISEARCH_SYNC_INTERVAL} * * * *`
      : undefined;

  public async perform() {
    if (!MeilisearchAdapter.isAvailable) {
      Logger.debug("Meilisearch unavailable, skipping bulk sync");
      return;
    }

    Logger.info("Starting Meilisearch bulk sync");

    try {
      // Sync documents updated in the last hour (to catch any missed updates)
      const documents = await Document.findAll({
        where: {
          updatedAt: {
            [Op.gt]: addHours(new Date(), -1),
          },
          deletedAt: null,
        },
        limit: 1000, // Process in batches of 1000
      });

      Logger.info(`Syncing ${documents.length} documents to Meilisearch`);

      for (const document of documents) {
        await MeilisearchHelper.indexDocument(document);
      }

      Logger.info("Meilisearch bulk sync completed successfully");
    } catch (error) {
      Logger.error("Meilisearch bulk sync failed", error);
      throw error;
    }
  }
}
