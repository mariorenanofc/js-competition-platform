// pages/api/challenges/index.ts
import type { NextApiRequest, NextApiResponse } from 'next';
import { adminDb } from '../../../lib/firebase-admin'; // Importe a instância do Firestore do Admin SDK
import * as admin from 'firebase-admin'; // Para FieldValue.serverTimestamp()
import { getToken } from 'next-auth/jwt'; // Use getToken

// --- DEFINIÇÕES DE INTERFACE (ADICIONADAS AQUI) ---
interface ChallengeQuestion {
  questionText: string;
  options: string[];
  correctAnswer: string;
  points: number;
}

interface ChallengePayload { // O que vem do frontend no POST
  title: string;
  description: string;
  type: 'multiple_choice' | 'code_challenge';
  questions: ChallengeQuestion[];
}

interface ChallengeDocument { // O que será salvo/lido no Firestore
  id: string;
  title: string;
  description: string;
  type: 'multiple_choice' | 'code_challenge';
  questions: ChallengeQuestion[];
  releaseDate: admin.firestore.Timestamp | Date; // Pode ser Timestamp (do BD) ou Date (após toDate())
  dueDate: admin.firestore.Timestamp | Date;
  status: 'draft' | 'published' | 'archived';
  createdBy: string;
  createdAt: admin.firestore.Timestamp | Date;
  lastEditedAt: admin.firestore.Timestamp | Date;
  sourceFileUrl?: string | null; // Opcional
}
// --- FIM DAS INTERFACES ---


export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // 1. Obtenha o token JWT e proteja a API Route
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });

  // Proteção de rota: Apenas tutores logados podem acessar/modificar desafios
  if (!token || token.role !== 'tutor' || !token.sub) {
    console.error("Erro: Token JWT não encontrado, role inválido ou user ID faltando para acesso a desafios.");
    if (token) { // Loga detalhes se o token existe mas o role está incorreto
        console.error("Detalhes do token (role/sub):", { role: token.role, sub: token.sub });
    }
    return res.status(403).json({ message: 'Forbidden: Only tutors can manage challenges.' });
  }

  const createdByUserId = token.sub; // O ID do usuário logado via JWT

  // --- LÓGICA REESTRUTURADA PARA TRATAR MÚLTIPLOS MÉTODOS ---
  if (req.method === 'GET') {
    try {
      const challengesRef = adminDb.collection('challenges');
      const snapshot = await challengesRef.orderBy('createdAt', 'desc').get();
      
      const challenges: ChallengeDocument[] = [];
      snapshot.forEach(doc => {
        const data = doc.data();
        challenges.push({
          id: doc.id,
          title: data.title,
          description: data.description,
          type: data.type,
          questions: data.questions,
          releaseDate: data.releaseDate?.toDate ? data.releaseDate.toDate() : data.releaseDate,
          dueDate: data.dueDate?.toDate ? data.dueDate.toDate() : data.dueDate,
          status: data.status,
          createdBy: data.createdBy,
          createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : data.createdAt,
          lastEditedAt: data.lastEditedAt?.toDate ? data.lastEditedAt.toDate() : data.lastEditedAt,
          sourceFileUrl: data.sourceFileUrl || null,
        });
      });

      return res.status(200).json({ challenges });

    } catch (error) {
      console.error('Erro ao buscar desafios do Firestore via Admin SDK:', error);
      return res.status(500).json({ message: 'Failed to fetch challenges.' });
    }
  } else if (req.method === 'POST') {
    const { title, description, type, questions } = req.body as ChallengePayload;

    if (!title || title.trim() === '' ||
        !description || description.trim() === '' ||
        !type || !['multiple_choice', 'code_challenge'].includes(type) ||
        !questions || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ message: 'Bad Request: Missing or invalid challenge data.' });
    }

    const questionsValid = questions.every(q =>
      typeof q.questionText === 'string' && q.questionText.trim() !== '' &&
      Array.isArray(q.options) && q.options.length === 4 && q.options.every(opt => typeof opt === 'string' && opt.trim() !== '') &&
      typeof q.correctAnswer === 'string' && q.correctAnswer.trim().length === 1 &&
      typeof q.points === 'number' && q.points > 0
    );

    if (!questionsValid) {
      return res.status(400).json({ message: 'Bad Request: Invalid question format or missing fields in questions array.' });
    }

    try {
      const newChallengeRef = adminDb.collection('challenges').doc();

      await newChallengeRef.set({
        id: newChallengeRef.id,
        title: title,
        description: description,
        type: type,
        questions: questions,
        releaseDate: admin.firestore.FieldValue.serverTimestamp(),
        dueDate: admin.firestore.Timestamp.fromMillis(Date.now() + 7 * 24 * 60 * 60 * 1000),
        status: 'draft',
        createdBy: createdByUserId,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        lastEditedAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      return res.status(201).json({
        message: 'Challenge created successfully!',
        challengeId: newChallengeRef.id,
      });

    } catch (error) {
      console.error('Erro ao salvar desafio no Firestore via Admin SDK:', error);
      return res.status(500).json({ message: 'Failed to create challenge.' });
    }
  } else {
    // Se o método não for GET nem POST, retorna Method Not Allowed
    return res.status(405).json({ message: 'Method Not Allowed' });
  }
}