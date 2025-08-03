import type { NextApiRequest, NextApiResponse } from "next";
import { adminDb } from "../../../lib/firebase-admin";
import * as admin from "firebase-admin";
import { getToken } from "next-auth/jwt";

// --- DEFINIÇÕES DE INTERFACE ---
interface ChallengeQuestion {
  questionText: string;
  options: string[];
  correctAnswer: string;
  points: number;
}

interface ChallengePayload {
  // Para PUT (o que vem do frontend)
  title?: string;
  description?: string;
  type?: "multiple_choice" | "code_challenge";
  questions?: ChallengeQuestion[];
  status?: "draft" | "published" | "archived";
  releaseDate?: admin.firestore.Timestamp | Date; // Adicionado para permitir update de datas
  dueDate?: admin.firestore.Timestamp | Date;
}

interface ChallengeDocument {
  // Como o documento está no Firestore (com FieldValue para escrita)
  id: string;
  title: string;
  description: string;
  type: "multiple_choice" | "code_challenge";
  questions: ChallengeQuestion[];
  // **CORRIGIDO AQUI:** Adicionado admin.firestore.FieldValue como tipo possível
  releaseDate: admin.firestore.Timestamp | Date | admin.firestore.FieldValue;
  dueDate: admin.firestore.Timestamp | Date | admin.firestore.FieldValue;
  status: "draft" | "published" | "archived";
  createdBy: string;
  // **CORRIGIDO AQUI:** Adicionado admin.firestore.FieldValue como tipo possível
  createdAt: admin.firestore.Timestamp | Date | admin.firestore.FieldValue;
  lastEditedAt: admin.firestore.Timestamp | Date | admin.firestore.FieldValue;
  sourceFileUrl?: string | null;
}
// --- FIM DAS INTERFACES ---

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const { id } = req.query;

  if (!id || typeof id !== "string") {
    return res
      .status(400)
      .json({ message: "Bad Request: Challenge ID is missing or invalid." });
  }

  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });

  if (!token || token.role !== "tutor" || !token.sub) {
    console.error(
      "Erro: Token JWT não encontrado, role inválido ou user ID faltando para gestão de desafio específico."
    );
    if (token) {
      console.error("Detalhes do token (role/sub):", {
        role: token.role,
        sub: token.sub,
      });
    }
    return res
      .status(403)
      .json({ message: "Forbidden: Only tutors can manage challenges." });
  }

  // --- Lógica para diferentes métodos HTTP ---
  if (req.method === "GET") {
    try {
      const challengeRef = adminDb.collection("challenges").doc(id);
      const challengeSnap = await challengeRef.get();

      if (!challengeSnap.exists) {
        return res.status(404).json({ message: "Challenge Not Found." });
      }

      const challengeData = challengeSnap.data() as ChallengeDocument;
      // **CORRIGIDO AQUI:** Verificação 'instanceof' antes de chamar toDate()
      const formattedChallenge: ChallengeDocument = {
        ...challengeData,
        id: challengeSnap.id,
        releaseDate:
          challengeData.releaseDate instanceof admin.firestore.Timestamp
            ? challengeData.releaseDate.toDate()
            : challengeData.releaseDate,
        dueDate:
          challengeData.dueDate instanceof admin.firestore.Timestamp
            ? challengeData.dueDate.toDate()
            : challengeData.dueDate,
        createdAt:
          challengeData.createdAt instanceof admin.firestore.Timestamp
            ? challengeData.createdAt.toDate()
            : challengeData.createdAt,
        lastEditedAt:
          challengeData.lastEditedAt instanceof admin.firestore.Timestamp
            ? challengeData.lastEditedAt.toDate()
            : challengeData.lastEditedAt,
      };

      return res.status(200).json({ challenge: formattedChallenge });
    } catch (error) {
      console.error("Erro ao buscar desafio específico do Firestore:", error);
      return res
        .status(500)
        .json({ message: "Failed to fetch challenge details." });
    }
  } else if (req.method === "PUT") {
    const { title, description, type, questions, status } =
      req.body as ChallengePayload;

    if (!title && !description && !type && !questions && !status) {
      return res
        .status(400)
        .json({ message: "Bad Request: No data provided for update." });
    }

    const updateData: Partial<ChallengeDocument> = {
      lastEditedAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    if (title) updateData.title = title;
    if (description) updateData.description = description;
    if (type) updateData.type = type;
    if (status) updateData.status = status;
    if (questions) {
      const questionsValid = questions.every(
        (q) =>
          typeof q.questionText === "string" &&
          q.questionText.trim() !== "" &&
          Array.isArray(q.options) &&
          q.options.length === 4 &&
          q.options.every(
            (opt) => typeof opt === "string" && opt.trim() !== ""
          ) &&
          typeof q.correctAnswer === "string" &&
          q.correctAnswer.trim().length === 1 &&
          typeof q.points === "number" &&
          q.points > 0
      );
      if (!questionsValid) {
        return res.status(400).json({
          message: "Bad Request: Invalid question format in update payload.",
        });
      }
      updateData.questions = questions;
    }

    try {
      const challengeRef = adminDb.collection("challenges").doc(id);
      await challengeRef.update(updateData);

      return res
        .status(200)
        .json({ message: "Challenge updated successfully!", challengeId: id });
    } catch (error) {
      console.error("Erro ao atualizar desafio no Firestore:", error);
      return res.status(500).json({ message: "Failed to update challenge." });
    }
  } else if (req.method === "DELETE") {
    try {
      const challengeRef = adminDb.collection("challenges").doc(id);
      await challengeRef.delete();

      return res
        .status(200)
        .json({ message: "Challenge deleted successfully!" });
    } catch (error) {
      console.error("Erro ao excluir desafio do Firestore:", error);
      return res.status(500).json({ message: "Failed to delete challenge." });
    }
  } else {
    return res.status(405).json({ message: "Method Not Allowed" });
  }
}
