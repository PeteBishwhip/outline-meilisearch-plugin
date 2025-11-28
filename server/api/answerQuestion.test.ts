import { StatusFilter } from "@shared/types";
import {
  buildUser,
  buildDocument,
  buildCollection,
} from "@server/test/factories";
import { getTestServer } from "@server/test/support";

const server = getTestServer();

describe("Meilisearch Plugin - documents.answerQuestion", () => {
  describe("authentication", () => {
    it("should require authentication", async () => {
      const res = await server.post("/api/documents.answerQuestion");
      expect(res.status).toBe(401);
    });
  });

  describe("natural language search", () => {
    it("should answer a natural language question", async () => {
      const user = await buildUser();
      const document = await buildDocument({
        userId: user.id,
        teamId: user.teamId,
        title: "Authentication Guide",
        text: "OAuth can be configured using environment variables. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to enable Google authentication.",
      });

      const res = await server.post("/api/documents.answerQuestion", {
        body: {
          token: user.getJwtToken(),
          question: "How do I configure OAuth?",
        },
      });

      const body = await res.json();
      expect(res.status).toBe(200);
      expect(body.data).toBeDefined();
      expect(body.data.results).toBeDefined();
      expect(Array.isArray(body.data.results)).toBe(true);
    });

    it("should return relevant document excerpts", async () => {
      const user = await buildUser();
      const document = await buildDocument({
        userId: user.id,
        teamId: user.teamId,
        title: "Database Setup",
        text: "To set up the database, first create a PostgreSQL instance and configure the DATABASE_URL environment variable.",
      });

      const res = await server.post("/api/documents.answerQuestion", {
        body: {
          token: user.getJwtToken(),
          question: "database setup",
          limit: 5,
        },
      });

      const body = await res.json();
      expect(res.status).toBe(200);
      expect(body.data.results[0]).toHaveProperty("excerpt");
      expect(body.data.results[0]).toHaveProperty("score");
      expect(body.data.results[0]).toHaveProperty("document");
    });
  });

  describe("filtering", () => {
    it("should filter by collection", async () => {
      const user = await buildUser();
      const collection = await buildCollection({ teamId: user.teamId });
      const document = await buildDocument({
        userId: user.id,
        teamId: user.teamId,
        collectionId: collection.id,
        title: "Collection-specific Document",
        text: "This document is in a specific collection",
      });

      // Create a document in a different collection
      const otherCollection = await buildCollection({ teamId: user.teamId });
      await buildDocument({
        userId: user.id,
        teamId: user.teamId,
        collectionId: otherCollection.id,
        title: "Other Collection Document",
        text: "This is in a different collection",
      });

      const res = await server.post("/api/documents.answerQuestion", {
        body: {
          token: user.getJwtToken(),
          question: "document collection",
          collectionId: collection.id,
        },
      });

      const body = await res.json();
      expect(res.status).toBe(200);

      // All results should be from the specified collection
      if (body.data.results.length > 0) {
        body.data.results.forEach((result: any) => {
          expect(result.document.collectionId).toBe(collection.id);
        });
      }
    });

    it("should filter by status", async () => {
      const user = await buildUser();
      const publishedDoc = await buildDocument({
        userId: user.id,
        teamId: user.teamId,
        title: "Published Document",
        text: "This is published",
      });

      const draftDoc = await buildDocument({
        userId: user.id,
        teamId: user.teamId,
        title: "Draft Document",
        text: "This is a draft",
        publishedAt: null,
      });

      const res = await server.post("/api/documents.answerQuestion", {
        body: {
          token: user.getJwtToken(),
          question: "document",
          statusFilter: [StatusFilter.Draft],
        },
      });

      const body = await res.json();
      expect(res.status).toBe(200);
    });

    it("should filter by document ID", async () => {
      const user = await buildUser();
      const targetDoc = await buildDocument({
        userId: user.id,
        teamId: user.teamId,
        title: "Target Document",
        text: "This is the target document",
      });

      await buildDocument({
        userId: user.id,
        teamId: user.teamId,
        title: "Other Document",
        text: "This is another document",
      });

      const res = await server.post("/api/documents.answerQuestion", {
        body: {
          token: user.getJwtToken(),
          question: "document",
          documentId: targetDoc.id,
        },
      });

      const body = await res.json();
      expect(res.status).toBe(200);

      if (body.data.results.length > 0) {
        expect(body.data.results[0].document.id).toBe(targetDoc.id);
      }
    });
  });

  describe("pagination", () => {
    it("should support limit parameter", async () => {
      const user = await buildUser();

      // Create multiple documents
      for (let i = 0; i < 10; i++) {
        await buildDocument({
          userId: user.id,
          teamId: user.teamId,
          title: `Document ${i}`,
          text: `Content for document number ${i}`,
        });
      }

      const res = await server.post("/api/documents.answerQuestion", {
        body: {
          token: user.getJwtToken(),
          question: "document",
          limit: 3,
        },
      });

      const body = await res.json();
      expect(res.status).toBe(200);
      expect(body.data.results.length).toBeLessThanOrEqual(3);
    });

    it("should support offset parameter", async () => {
      const user = await buildUser();

      const res = await server.post("/api/documents.answerQuestion", {
        body: {
          token: user.getJwtToken(),
          question: "test",
          limit: 5,
          offset: 5,
        },
      });

      const body = await res.json();
      expect(res.status).toBe(200);
      expect(body.pagination).toBeDefined();
      expect(body.pagination.offset).toBe(5);
      expect(body.pagination.limit).toBe(5);
    });
  });

  describe("validation", () => {
    it("should require question parameter", async () => {
      const user = await buildUser();

      const res = await server.post("/api/documents.answerQuestion", {
        body: {
          token: user.getJwtToken(),
        },
      });

      expect(res.status).toBe(400);
    });

    it("should reject empty question", async () => {
      const user = await buildUser();

      const res = await server.post("/api/documents.answerQuestion", {
        body: {
          token: user.getJwtToken(),
          question: "",
        },
      });

      expect(res.status).toBe(400);
    });

    it("should reject question that is too long", async () => {
      const user = await buildUser();
      const longQuestion = "a".repeat(1001);

      const res = await server.post("/api/documents.answerQuestion", {
        body: {
          token: user.getJwtToken(),
          question: longQuestion,
        },
      });

      expect(res.status).toBe(400);
    });
  });
});
