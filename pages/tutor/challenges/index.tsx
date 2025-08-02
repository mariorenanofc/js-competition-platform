// pages/tutor/challenges/index.tsx
import React, { useState, useEffect } from 'react'; // Importar useState e useEffect
import Head from 'next/head';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import Link from 'next/link';
import { useSession } from 'next-auth/react';

// Interfaces para os dados do desafio (precisam ser consistentes com a API)
interface ChallengeQuestion {
  questionText: string;
  options: string[];
  correctAnswer: string;
  points: number;
}

interface Challenge {
  id: string;
  title: string;
  description: string;
  type: 'multiple_choice' | 'code_challenge';
  questions: ChallengeQuestion[];
  releaseDate: string; // Ou Date, dependendo de como você quer exibir (string para simplicidade de exibição)
  dueDate: string;     // Ou Date
  status: 'draft' | 'published' | 'archived';
  createdBy: string;
  createdAt: string;
  lastEditedAt: string;
  sourceFileUrl?: string | null;
}


const ChallengeListPage: React.FC = () => {
  const { data: session, status: sessionStatus } = useSession();
  const [challenges, setChallenges] = useState<Challenge[]>([]); // Estado para armazenar os desafios
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchChallenges = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch('/api/challenges', {
          method: 'GET', // Chama a API Route com método GET
          headers: { 'Content-Type': 'application/json' },
        });

        const data = await response.json();

        if (response.ok) {
          // Os campos de data vêm como objetos Timestamp ou Date, convertemos para string para exibição fácil
          const formattedChallenges = data.challenges.map((challenge: Challenge) => ({
            ...challenge,
            releaseDate: new Date(challenge.releaseDate).toLocaleDateString('pt-BR'),
            dueDate: new Date(challenge.dueDate).toLocaleDateString('pt-BR'),
            createdAt: new Date(challenge.createdAt).toLocaleDateString('pt-BR'),
            lastEditedAt: new Date(challenge.lastEditedAt).toLocaleDateString('pt-BR'),
          }));
          setChallenges(formattedChallenges);
        } else {
          setError(data.message || 'Erro ao buscar desafios.');
          console.error('Erro ao buscar desafios:', data);
        }
      } catch (err) {
        setError('Erro de rede ao buscar desafios.');
        console.error('Erro de rede:', err);
      } finally {
        setLoading(false);
      }
    };

    if (sessionStatus === "authenticated" && session?.user?.role === 'tutor') {
      fetchChallenges();
    }
    // Não busca se não estiver autenticado ou não for tutor, o middleware já redirecionaria.
  }, [sessionStatus, session]); // Refetch quando o status da sessão muda

  if (sessionStatus === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-light text-blue-dark">
        Carregando página...
      </div>
    );
  }

  // Lógica de proteção de role para a página (redundante com middleware, mas boa prática)
  if (session?.user?.role !== 'tutor') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-red-100 text-red-700 flex-col">
        <p className="text-xl font-bold mb-4">Acesso negado.</p>
        <p className="mb-4">Você não tem permissão de tutor para acessar esta página.</p>
        <Link href="/dashboard" className="ml-4 text-blue-dark underline">Ir para Dashboard</Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-gray-light">
      <Head>
        <title>Gerenciar Desafios | Painel do Tutor</title>
      </Head>

      <Header />

      <main className="flex-grow container mx-auto px-4 py-8">
        <h1 className="text-4xl font-bold text-blue-dark mb-6 text-center">
          Gerenciar Desafios
        </h1>
        <p className="text-lg text-gray-dark mb-8 text-center">
          Aqui você poderá ver, editar e gerenciar todos os desafios da competição.
        </p>

        <div className="text-center mb-8">
          <Link href="/tutor/challenges/create" className="bg-orange-primary hover:bg-orange-600 text-white font-bold py-2 px-4 rounded-lg transition duration-300 shadow-md">
            Criar Novo Desafio
          </Link>
        </div>

        {loading && <p className="text-center text-blue-dark">Carregando desafios...</p>}
        {error && <p className="text-center text-red-500">Erro: {error}</p>}

        {!loading && !error && challenges.length === 0 ? (
          <div className="mt-8 p-4 bg-white rounded-lg shadow-md text-center">
            <p className="text-gray-600">Nenhum desafio encontrado. Crie um novo para começar!</p>
          </div>
        ) : (
          !loading && challenges.length > 0 && (
            <div className="mt-8 p-4 bg-white rounded-lg shadow-md overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Título</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tipo</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Publicação</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Prazo</th>
                    <th scope="col" className="relative px-6 py-3"><span className="sr-only">Ações</span></th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {challenges.map((challenge) => (
                    <tr key={challenge.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-blue-dark">{challenge.title}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{challenge.type === 'multiple_choice' ? 'Múltipla Escolha' : 'Desafio de Código'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          challenge.status === 'published' ? 'bg-green-100 text-green-800' :
                          challenge.status === 'draft' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {challenge.status.charAt(0).toUpperCase() + challenge.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{challenge.releaseDate}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{challenge.dueDate}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <Link href={`/tutor/challenges/${challenge.id}`} className="text-orange-primary hover:text-orange-600 mr-4">
                          Editar
                        </Link>
                        {/* Botão de Excluir (implementar depois) */}
                        <button className="text-red-500 hover:text-red-600">
                          Excluir
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </main>

      <Footer />
    </div>
  );
};

export default ChallengeListPage;