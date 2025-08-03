// pages/tutor/challenges/[id].tsx
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router'; // Para obter o ID do desafio da URL
import Head from 'next/head';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ChallengeForm from '@/components/tutor/ChallengeForm'; // Reutiliza o formulário de criação/edição
import Link from 'next/link';
import { useSession } from 'next-auth/react'; // Para verificar o role do usuário

// Interfaces (devem ser as mesmas usadas em pages/api/challenges/[id].ts)
interface ChallengeQuestion {
  questionText: string;
  options: string[];
  correctAnswer: string;
  points: number;
}

interface ChallengeDataForForm { // Dados do desafio para o estado do formulário
  title: string;
  description: string;
  type: 'multiple_choice' | 'code_challenge';
  questions: ChallengeQuestion[];
  status: 'draft' | 'published' | 'archived'; // Status agora é editável
  releaseDate?: string; // Convertido para string para input date
  dueDate?: string;     // Convertido para string para input date
  sourceFileUrl?: string | null;
}

const EditChallengePage: React.FC = () => {
  const router = useRouter();
  const { id } = router.query; // Pega o ID do desafio da URL (ex: 'hs68oykVDOOD668z2tLF')
  const { data: session, status: sessionStatus } = useSession();

  const [challenge, setChallenge] = useState<ChallengeDataForForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchChallenge = async () => {
      if (!id || sessionStatus !== "authenticated" || session?.user?.role !== 'tutor') {
        setLoading(false); // Não tenta buscar se não tiver ID ou não for tutor autenticado
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/challenges/${id}`, { method: 'GET' });
        const data = await response.json();

        if (response.ok) {
          const fetchedChallenge = data.challenge;
          // Converte objetos Date para string ISO para preencher inputs de tipo 'date'
          setChallenge({
            title: fetchedChallenge.title,
            description: fetchedChallenge.description,
            type: fetchedChallenge.type,
            questions: fetchedChallenge.questions,
            status: fetchedChallenge.status,
            releaseDate: fetchedChallenge.releaseDate ? new Date(fetchedChallenge.releaseDate).toISOString().split('T')[0] : '',
            dueDate: fetchedChallenge.dueDate ? new Date(fetchedChallenge.dueDate).toISOString().split('T')[0] : '',
            sourceFileUrl: fetchedChallenge.sourceFileUrl,
          });
        } else {
          setError(data.message || 'Erro ao buscar desafio para edição.');
          console.error('Erro na API de busca de desafio:', data);
        }
      } catch (err) {
        setError('Erro de rede ao buscar desafio para edição.');
        console.error('Erro de rede:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchChallenge();
  }, [id, sessionStatus, session]); // Refetch quando ID ou status da sessão muda

  if (sessionStatus === "loading" || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-light text-blue-dark">
        Carregando desafio para edição...
      </div>
    );
  }

  // Proteção de role (redundante com middleware, mas útil aqui para mensagem clara)
  if (session?.user?.role !== 'tutor') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-red-100 text-red-700 flex-col">
        <p className="text-xl font-bold mb-4">Acesso negado.</p>
        <p className="mb-4">Você não tem permissão de tutor para acessar esta página.</p>
        <Link href="/dashboard" className="ml-4 text-blue-dark underline">Ir para Dashboard</Link>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-light text-red-700">
        <p>Erro: {error}</p>
      </div>
    );
  }

  if (!challenge) { // Se não encontrou o desafio após carregar e sem erro
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-light text-blue-dark">
        <p>Desafio não encontrado ou não disponível para edição.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-gray-light">
      <Head>
        <title>Editar Desafio: {challenge.title} | Painel do Tutor</title>
      </Head>

      <Header />

      <main className="flex-grow container mx-auto px-4 py-8">
        <h1 className="text-4xl font-bold text-blue-dark mb-6 text-center">
          Editar Desafio
        </h1>
        {/* O ChallengeForm será usado para exibir e permitir a edição dos dados do desafio */}
        {/* O ID do desafio é passado para que o formulário saiba qual desafio atualizar */}
        <ChallengeForm initialData={challenge} challengeId={id as string} />
      </main>

      <Footer />
    </div>
  );
};

export default EditChallengePage;