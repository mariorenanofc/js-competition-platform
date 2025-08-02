// pages/tutor/challenges/index.tsx
import React from 'react';
import Head from 'next/head';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import Link from 'next/link';
import { useSession } from 'next-auth/react'; // Para verificar o role do usuário

const ChallengeListPage: React.FC = () => {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-light text-blue-dark">
        Carregando página...
      </div>
    );
  }

  // Lógica de proteção de role para a página
  if (session?.user?.role !== 'tutor') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-red-100 text-red-700 flex-col">
        <p className="text-xl font-bold mb-4">Acesso negado.</p>
        <p className="mb-4">Você não tem permissão de tutor para acessar esta página.</p>
        <Link href="/dashboard" className="ml-4 text-blue-dark underline">Ir para Dashboard</Link>
      </div>
    );
  }

  // Futuramente, esta página buscará e listará os desafios do Firestore.
  // Por enquanto, é um placeholder.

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

        <div className="text-center">
          <Link href="/tutor/challenges/create" className="bg-orange-primary hover:bg-orange-600 text-white font-bold py-2 px-4 rounded-lg transition duration-300 shadow-md">
            Criar Novo Desafio
          </Link>
        </div>

        {/* Futuramente, uma tabela com a lista de desafios */}
        <div className="mt-8 p-4 bg-white rounded-lg shadow-md">
          <p className="text-gray-600">Nenhum desafio encontrado. Crie um novo para começar!</p>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default ChallengeListPage;