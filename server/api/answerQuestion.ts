import Router from "koa-router";
import auth from "@server/middlewares/authentication";
import validate from "@server/middlewares/validate";
import { presentDocument, presentPolicies } from "@server/presenters";
import { APIContext } from "@server/types";
import SearchHelper from "@server/models/helpers/SearchHelper";
import Logger from "@server/logging/Logger";
import MeilisearchAdapter from "../storage/MeilisearchAdapter";
import MeilisearchHelper from "../helpers/MeilisearchHelper";
import * as T from "./schema";

const router = new Router();

router.post(
  "documents.answerQuestion",
  auth(),
  validate(T.AnswerQuestionSchema),
  async (ctx: APIContext<T.AnswerQuestionReq>) => {
    const { user } = ctx.state.auth;
    const { question, collectionId, documentId, statusFilter, limit, offset } =
      ctx.input.body;

    // Check if Meilisearch is available
    if (!MeilisearchAdapter.isAvailable) {
      Logger.info("Meilisearch unavailable, falling back to PostgreSQL search");

      // Fallback to existing PostgreSQL full-text search
      const searchResults = await SearchHelper.searchForUser(user, {
        query: question,
        collectionId: collectionId || undefined,
        documentIds: documentId ? [documentId] : undefined,
        statusFilter: statusFilter || undefined,
        limit,
        offset,
      });

      ctx.body = {
        data: {
          results: searchResults.results.map((result) => ({
            document: presentDocument(ctx, result.document),
            score: result.ranking,
            excerpt: result.context || "",
          })),
          total: searchResults.total,
        },
        pagination: {
          limit,
          offset,
          total: searchResults.total,
        },
      };
      return;
    }

    // Use Meilisearch for semantic/natural language search
    const results = await MeilisearchHelper.search(user, {
      question,
      collectionId,
      documentIds: documentId ? [documentId] : undefined,
      statusFilter,
      limit,
      offset,
    });

    ctx.body = {
      data: {
        results: results.results.map((result) => ({
          document: presentDocument(ctx, result.document),
          score: result.score,
          excerpt: result.excerpt,
        })),
        total: results.total,
      },
      pagination: {
        limit,
        offset,
        total: results.total,
      },
      policies: results.results.flatMap((result) =>
        presentPolicies(user, [result.document])
      ),
    };
  }
);

export default router;
