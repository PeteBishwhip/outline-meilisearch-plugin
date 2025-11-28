import env from "@server/env";
import { PluginManager, Hook } from "@server/utils/PluginManager";
import config from "../plugin.json";
import answerQuestionRouter from "./api/answerQuestion";
import MeilisearchSyncProcessor from "./processors/MeilisearchSyncProcessor";
import MeilisearchBulkSyncTask from "./tasks/BulkSyncTask";
import MeilisearchAdapter from "./storage/MeilisearchAdapter";
import MeilisearchHelper from "./helpers/MeilisearchHelper";

// Initialize Meilisearch on startup
if (env.MEILISEARCH_ENABLED) {
  MeilisearchAdapter.connect().then(() => {
    MeilisearchHelper.initialize();
  });
}

// Register plugin components
PluginManager.add([
  {
    ...config,
    type: Hook.API,
    value: answerQuestionRouter,
  },
  {
    type: Hook.Processor,
    value: MeilisearchSyncProcessor,
  },
  {
    type: Hook.Task,
    value: MeilisearchBulkSyncTask,
  },
]);
