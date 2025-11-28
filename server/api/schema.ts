import { z } from "zod";
import { StatusFilter } from "@shared/types";
import { BaseSchema } from "@server/routes/api/schema";

export const AnswerQuestionSchema = BaseSchema.extend({
  body: z.object({
    /** The natural language question to answer */
    question: z.string().min(1).max(1000),

    /** Filter results to a specific collection */
    collectionId: z.string().uuid().optional(),

    /** Filter results to a specific document */
    documentId: z.string().uuid().optional(),

    /** Filter by document status */
    statusFilter: z.array(z.nativeEnum(StatusFilter)).optional(),

    /** Maximum number of results to return */
    limit: z.number().min(1).max(100).default(10),

    /** Pagination offset */
    offset: z.number().min(0).default(0),
  }),
});

export type AnswerQuestionReq = z.infer<typeof AnswerQuestionSchema>;
