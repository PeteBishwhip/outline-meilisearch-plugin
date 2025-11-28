#!/usr/bin/env ts-node

/**
 * Bulk sync script to index all existing documents into Meilisearch.
 * Run this once after enabling the plugin to index existing content.
 *
 * Usage: yarn ts-node scripts/bulkSync.ts
 */

import "../../../server/bootstrap";
import { Document } from "@server/models";
import Logger from "@server/logging/Logger";
import MeilisearchAdapter from "../server/storage/MeilisearchAdapter";
import MeilisearchHelper from "../server/helpers/MeilisearchHelper";

async function main() {
  console.log("🚀 Starting Meilisearch bulk sync...\n");

  // Initialize Meilisearch connection
  await MeilisearchAdapter.connect();

  if (!MeilisearchAdapter.isAvailable) {
    console.error("❌ Meilisearch is not available. Check your configuration.");
    process.exit(1);
  }

  // Initialize index settings
  console.log("⚙️  Configuring index settings...");
  await MeilisearchHelper.initialize();

  // Count total documents
  const totalCount = await Document.count({
    where: { deletedAt: null },
  });
  console.log(`📄 Found ${totalCount} documents to sync\n`);

  // Sync documents in batches
  const batchSize = 100;
  let offset = 0;
  let totalSynced = 0;

  while (true) {
    const documents = await Document.findAll({
      where: { deletedAt: null },
      limit: batchSize,
      offset,
    });

    if (documents.length === 0) {
      break;
    }

    console.log(
      `📤 Syncing batch ${Math.floor(offset / batchSize) + 1} (${offset + 1}-${
        offset + documents.length
      } of ${totalCount})...`
    );

    for (const document of documents) {
      try {
        await MeilisearchHelper.indexDocument(document);
        totalSynced++;
      } catch (error) {
        Logger.error(`Failed to index document ${document.id}`, error);
      }
    }

    offset += batchSize;

    // Show progress
    const progress = Math.round((totalSynced / totalCount) * 100);
    console.log(`   Progress: ${totalSynced}/${totalCount} (${progress}%)`);
  }

  console.log(`\n✅ Sync completed successfully!`);
  console.log(`   Total documents synced: ${totalSynced}`);
  process.exit(0);
}

main().catch((error) => {
  console.error("\n❌ Sync failed:", error);
  process.exit(1);
});
