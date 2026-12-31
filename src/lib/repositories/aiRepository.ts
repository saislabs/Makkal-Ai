import { FieldValue } from "@/lib/firebase/admin";
import { ChatMessage } from "@/types/chat";
import { getActiveAdminDb, withDevFirestoreTimeout } from "./firestore-helpers";

export interface AIConversation {
  id: string;
  citizenSessionId?: string;
  language: "ta" | "en";
  createdAt: string;
  updatedAt: string;
  lastMessageSnippet: string;
}

export interface AIFeedbackRecord {
  id: string;
  messageId: string;
  conversationId?: string;
  type: "liked" | "disliked";
  timestamp: string;
  comment?: string;
}

/**
 * Strict Zero-Retention AI Repository:
 * Citizen queries, chat messages, and feedback text/PII are never stored in Firestore or server memory.
 * Only anonymous aggregate satisfaction tallies (`likedCount`/`dislikedCount`) are incremented without any query or user identifiers.
 */
export class AIRepository {
  static async saveMessage(
    _conversationId: string,
    _message: ChatMessage,
    _language: "ta" | "en" = "ta"
  ): Promise<void> {
    // Intentional no-op: zero chat data retention policy
    return;
  }

  static async getHistory(_conversationId: string): Promise<ChatMessage[]> {
    // Zero-retention policy: no conversation history is persisted
    return [];
  }

  static async recordFeedback(
    feedback: Omit<AIFeedbackRecord, "id" | "timestamp">
  ): Promise<void> {
    const db = getActiveAdminDb();
    if (!db) return;
    try {
      const counterField = feedback.type === "liked" ? "likedCount" : "dislikedCount";
      await withDevFirestoreTimeout(
        db
          .collection("aiMetrics")
          .doc("feedbackSummary")
          .set(
            {
              [counterField]: FieldValue.increment(1),
              updatedAt: new Date().toISOString(),
            },
            { merge: true }
          ),
        "AIRepository.recordFeedback"
      );
    } catch {
      // Non-blocking aggregate telemetry
    }
  }

  static async saveFeedback(
    feedback: Omit<AIFeedbackRecord, "id" | "timestamp">
  ): Promise<void> {
    return this.recordFeedback(feedback);
  }
}
