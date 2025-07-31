// pages/dashboard/challenge/[id].tsx
import React from "react";
import { useRouter } from "next/router"; // Para obter o ID do desafio da URL
import Head from "next/head";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { useSession } from "next-auth/react"; // Para acessar dados da sessão
// Importe o componente do questionário que criaremos em breve
import QuizForm from "@/components/quiz/QuizForm";

// Mock de um desafio único para teste
// Futuramente, este desafio será buscado do Firestore
const mockChallenge = {
  id: "1",
  title: "Introdução ao JavaScript",
  description:
    "Conceitos básicos de variáveis e tipos de dados, tipos de operadores e estruturas de controle simples.",
  type: "multiple_choice",
  questions: [
    {
      questionText:
        "Qual palavra-chave é usada para declarar uma variável em JavaScript que não pode ser reatribuída?",
      options: ["A) var", "B) let", "C) const", "D) new"],
      correctAnswer: "C",
      points: 1,
    },
    {
      questionText: "Qual o operador de igualdade estrita em JavaScript?",
      options: ["A) ==", "B) =", "C) ===", "D) !="],
      correctAnswer: "C",
      points: 1,
    },
    {
      questionText:
        "Qual estrutura de controle é usada para executar um bloco de código repetidamente enquanto uma condição for verdadeira?",
      options: ["A) if/else", "B) switch", "C) for", "D) while"],
      correctAnswer: "D",
      points: 1,
    },
  ],
  releaseDate: new Date("2025-07-28T09:00:00Z"),
  dueDate: new Date("2025-07-30T23:59:59Z"),
  status: "active",
  createdBy: "tutor123",
  createdAt: new Date("2025-07-27T10:00:00Z"),
  lastEditedAt: new Date("2025-07-27T10:00:00Z"),
  sourceFileUrl: "/challenges/intro_js.pdf",
};

const ChallengePage: React.FC = () => {
  const router = useRouter();
  const { id } = router.query; // Pega o ID da URL (ex: '1')
  const { data: session, status: sessionStatus } = useSession();

  // MOCK: Em um cenário real, você buscaria o desafio do Firestore usando o 'id'
  const challenge = mockChallenge; // Usamos o mock por enquanto

  if (sessionStatus === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-light text-blue-dark">
        Carregando desafio...
      </div>
    );
  }

  if (!challenge) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-light text-blue-dark">
        <p>Desafio não encontrado.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-gray-light">
      <Head>
        <title>{challenge.title} | JS Competition</title>
      </Head>

      <Header />

      <main className="flex-grow container mx-auto px-4 py-8">
        <h1 className="text-4xl font-bold text-blue-dark mb-4 text-center">
          {challenge.title}
        </h1>
        <p className="text-lg text-gray-dark mb-6 text-center">
          {challenge.description}
        </p>

        <div className="bg-white p-8 rounded-lg shadow-xl max-w-3xl mx-auto">
          <h2 className="text-2xl font-semibold text-orange-primary mb-6">
            Resolver Desafio
          </h2>
          {/* O componente QuizForm será renderizado aqui */}
          {/* Passamos as perguntas e o ID do desafio para ele */}
          <QuizForm
            questions={challenge.questions}
            challengeId={challenge.id}
          />
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default ChallengePage;
