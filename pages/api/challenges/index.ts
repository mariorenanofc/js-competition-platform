import type { NextApiRequest, NextApiResponse } from "next";
import { adminDb } from "../../../lib/firebase-admin"; // Importe a instância do Firestore do Admin SDK
import * as admin from "firebase-admin"; // Para FieldValue.serverTimestamp()
import { getToken } from "next-auth/jwt"; // <--- MUDANÇA AQUI: Use getToken

// Interface para os dados do desafio que esperamos do frontend
interface ChallengePayload {
  title: string;
  description: string;
  type: "multiple_choice" | "code_challenge"; // Tipos de desafio
  questions: Array<{
    questionText: string;
    options: string[];
    correctAnswer: string;
    points: number;
  }>;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // 1. Verifique o método da requisição (deve ser POST para criar)
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method Not Allowed" });
  }

  // 2. Obtenha o token JWT diretamente para validação (proteção da API Route)
  // Requer NEXTAUTH_SECRET configurado.
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });

  // Proteção de rota: Apenas tutores com um token válido podem criar desafios
  // E o token deve indicar que o usuário tem o papel de 'tutor'
  if (!token || token.role !== "tutor" || !token.sub) {
    // 'sub' é o ID do usuário no JWT
    console.error(
      "Erro: Token JWT não encontrado, role inválido ou user ID faltando na API de criação de desafios."
    );
    // Você pode logar mais detalhes do token aqui para depuração se 'debug: true' não for suficiente
    if (token) {
      console.error("Detalhes do token (role/sub):", {
        role: token.role,
        sub: token.sub,
      });
    }
    return res
      .status(403)
      .json({ message: "Forbidden: Only tutors can create challenges." });
  }

  const createdByUserId = token.sub; // O ID do usuário logado via JWT

  // 3. Obtenha os dados do desafio do corpo da requisição
  const { title, description, type, questions } = req.body as ChallengePayload;

  // 4. Validação básica dos dados recebidos
  if (
    !title ||
    title.trim() === "" ||
    !description ||
    description.trim() === "" ||
    !type ||
    !["multiple_choice", "code_challenge"].includes(type) ||
    !questions ||
    !Array.isArray(questions) ||
    questions.length === 0
  ) {
    return res
      .status(400)
      .json({ message: "Bad Request: Missing or invalid challenge data." });
  }

  // Validação mais profunda das perguntas
  const questionsValid = questions.every(
    (q) =>
      typeof q.questionText === "string" &&
      q.questionText.trim() !== "" &&
      Array.isArray(q.options) &&
      q.options.length === 4 &&
      q.options.every((opt) => typeof opt === "string" && opt.trim() !== "") &&
      typeof q.correctAnswer === "string" &&
      q.correctAnswer.trim().length === 1 &&
      typeof q.points === "number" &&
      q.points > 0
  );

  if (!questionsValid) {
    return res
      .status(400)
      .json({
        message:
          "Bad Request: Invalid question format or missing fields in questions array.",
      });
  }

  try {
    // 5. Crie um novo documento na coleção 'challenges' no Firestore
    const newChallengeRef = adminDb.collection("challenges").doc(); // Firestore gera um ID automático

    await newChallengeRef.set({
      id: newChallengeRef.id, // Armazena o ID gerado no próprio documento
      title: title,
      description: description,
      type: type,
      questions: questions,
      releaseDate: admin.firestore.FieldValue.serverTimestamp(), // Define a data de liberação como agora
      dueDate: admin.firestore.Timestamp.fromMillis(
        Date.now() + 7 * 24 * 60 * 60 * 1000
      ), // Ex: Válido por 7 dias a partir de agora
      status: "draft", // Por padrão, desafios são criados como rascunho
      createdBy: createdByUserId,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      lastEditedAt: admin.firestore.FieldValue.serverTimestamp(),
      // sourceFileUrl: ... // Se você for salvar a URL do arquivo original, adicione aqui
    });

    // 6. Envie a resposta de volta para o cliente
    return res.status(201).json({
      message: "Challenge created successfully!",
      challengeId: newChallengeRef.id,
    });
  } catch (error) {
    console.error("Erro ao salvar desafio no Firestore via Admin SDK:", error);
    return res.status(500).json({ message: "Failed to create challenge." });
  }
}
