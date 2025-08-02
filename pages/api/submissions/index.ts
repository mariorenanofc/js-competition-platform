import type { NextApiRequest, NextApiResponse } from "next";
import { adminDb } from "../../../lib/firebase-admin"; // Importe a instância do Firestore do Admin SDK
import * as admin from "firebase-admin"; // Para FieldValue.serverTimestamp()
import { getToken } from "next-auth/jwt"; // Importe getToken

// Interface para os dados de submissão que esperamos
interface SubmissionData {
  challengeId: string;
  answers: Record<string, string>; // { questionIndex: selectedOptionLetter }
}

// Interface para uma pergunta de desafio (para comparar respostas)
interface ChallengeQuestion {
  questionText: string;
  options: string[];
  correctAnswer: string;
  points: number; // Adicionar pontos por pergunta no modelo de dados
}

// Interface para o documento do desafio no Firestore (simplificado para o que precisamos aqui)
interface ChallengeDocument {
  title: string;
  description: string;
  questions: ChallengeQuestion[];
  // ... outras propriedades do desafio
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // 1. Verifique o método da requisição
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method Not Allowed" });
  }

  // --- Adicionado para depuração ---
  console.log("Debug: process.env.NEXTAUTH_URL =", process.env.NEXTAUTH_URL);
  console.log("Debug: req.headers.cookie =", req.headers.cookie);

  // 2. Obtenha o token JWT diretamente (proteção da API Route)
  // 'secret' é obrigatório aqui e deve ser o mesmo usado na configuração do NextAuth.js.
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });

  console.log("Debug: Token obtido por getToken =", token); // Inspecione o token aqui

  if (!token || token.role !== "tutor" || !token.sub) {
    // 'sub' (subject) é o campo padrão do JWT que contém o ID do usuário
    console.error(
      "Erro: Token JWT não encontrado ou inválido na API de submissão."
    );
    // Logar mais detalhes do token se estiver presente, mas malformado
    if (token) {
      console.error("Detalhes do token inválido:", token);
    }
    return res
      .status(401)
      .json({
        message: "Unauthorized: User not authenticated or role invalid.",
      });
  }

  const userId = token.sub; // O ID do usuário é o 'sub' do JWT

  // 3. Obtenha os dados da submissão do corpo da requisição
  const { challengeId, answers } = req.body as SubmissionData;

  if (!challengeId || !answers) {
    console.error("Erro: challengeId ou answers faltando na requisição.");
    return res
      .status(400)
      .json({ message: "Bad Request: Missing challengeId or answers." });
  }

  // 4. Busque o desafio original do Firestore para validar as respostas
  const challengeRef = adminDb.collection("challenges").doc(challengeId);
  const challengeSnap = await challengeRef.get();

  if (!challengeSnap.exists) {
    console.error(`Erro: Desafio com ID ${challengeId} não encontrado.`);
    return res.status(404).json({ message: "Challenge Not Found." });
  }

  const challengeData = challengeSnap.data() as ChallengeDocument;

  if (!challengeData.questions || challengeData.questions.length === 0) {
    console.error("Erro: Desafio não tem perguntas definidas.");
    return res
      .status(500)
      .json({ message: "Server Error: Challenge has no questions defined." });
  }

  // 5. Calcule a pontuação
  let correctCount = 0;
  let totalPointsEarned = 0;
  const detailedAnswers: {
    questionIndex: string;
    userAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
    pointsEarned: number;
  }[] = [];

  challengeData.questions.forEach((q, index) => {
    const userAnswer = answers[index.toString()];
    const isCorrect = userAnswer === q.correctAnswer;
    const pointsForQuestion = q.points || 1;

    if (isCorrect) {
      correctCount++;
      totalPointsEarned += pointsForQuestion;
    }

    detailedAnswers.push({
      questionIndex: index.toString(),
      userAnswer: userAnswer || "",
      correctAnswer: q.correctAnswer,
      isCorrect: isCorrect,
      pointsEarned: isCorrect ? pointsForQuestion : 0,
    });
  });

  const scorePercentage = (correctCount / challengeData.questions.length) * 100;

  // 6. Persista a submissão no Firestore
  const submissionRef = adminDb.collection("submissions").doc();

  await submissionRef.set({
    userId: userId,
    challengeId: challengeId,
    answers: detailedAnswers,
    score: totalPointsEarned,
    scorePercentage: scorePercentage,
    submittedAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  // 7. (Opcional) Atualize a pontuação total do aluno na coleção 'users'
  const userRef = adminDb.collection("users").doc(userId);
  await userRef.update({
    totalPoints: admin.firestore.FieldValue.increment(totalPointsEarned),
    lastChallengeCompletedAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  // 8. Envie a resposta de volta para o cliente
  return res.status(200).json({
    message: "Submission received and processed successfully!",
    submissionId: submissionRef.id,
    scorePercentage: scorePercentage,
    totalPointsEarned: totalPointsEarned,
    correctQuestions: correctCount,
  });
}
