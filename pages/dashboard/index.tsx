// pages/dashboard/index.tsx
import React from 'react';
import Head from 'next/head';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useSession, signOut } from 'next-auth/react';
import Link from 'next/link'; // Importar Link para botões ou navegação

interface Challenge {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'active' | 'completed'; // Exemplo de status
  dueDate?: Date;
}

const Dashboard: React.FC = () => {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-light text-blue-dark">
        Carregando dashboard...
      </div>
    );
  }

  // Dados de desafio mockados para visualização inicial
  // Futuramente, esses dados virão do Firestore
  const challenges: Challenge[] = [
    { id: '1', title: 'Introdução ao JavaScript', description: 'Conceitos básicos de variáveis e tipos de dados.', status: 'active', dueDate: new Date(2025, 7, 30) },
    { id: '2', title: 'Estruturas de Controle', description: 'Desafios com if/else e loops.', status: 'pending', dueDate: new Date(2025, 8, 5) },
    { id: '3', title: 'Funções e Escopo', description: 'Entenda como funções JS funcionam.', status: 'completed' },
  ];


  return (
    <div className="flex flex-col min-h-screen bg-gray-light">
      <Head>
        <title>Dashboard | JS Competition</title>
      </Head>

      <Header />

      <main className="flex-grow container mx-auto px-4 py-8">
        <h1 className="text-4xl font-bold text-blue-dark mb-6 text-center">
          Bem-vindo ao Dashboard, {session?.user?.name || 'Aluno'}!
        </h1>

        <section className="mb-8">
          <h2 className="text-3xl font-semibold text-blue-dark mb-4">Seus Desafios</h2>
          {challenges.length === 0 ? (
            <p className="text-gray-dark">Nenhum desafio disponível no momento.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {challenges.map((challenge) => (
                <div key={challenge.id} className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow duration-200">
                  <h3 className="text-xl font-bold text-orange-primary mb-2">{challenge.title}</h3>
                  <p className="text-gray-dark mb-3">{challenge.description}</p>
                  <div className="text-sm text-gray-500 mb-4">
                    Status: <span className={`font-semibold ${challenge.status === 'active' ? 'text-green-600' : challenge.status === 'pending' ? 'text-yellow-600' : 'text-blue-600'}`}>
                      {challenge.status.charAt(0).toUpperCase() + challenge.status.slice(1)}
                    </span>
                    {challenge.dueDate && challenge.status !== 'completed' && (
                      <span> - Prazo: {challenge.dueDate.toLocaleDateString('pt-BR')}</span>
                    )}
                  </div>
                  {challenge.status === 'active' && (
                    <Link href={`/dashboard/challenge/${challenge.id}`} className="inline-block bg-blue-dark hover:bg-blue-800 text-white font-bold py-2 px-4 rounded transition duration-300">
                      Começar Desafio
                    </Link>
                  )}
                  {challenge.status === 'completed' && (
                    <span className="inline-block bg-gray-400 text-white font-bold py-2 px-4 rounded cursor-not-allowed">
                      Desafio Concluído
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="text-center mt-12">
          <Link href="/dashboard/history" className="text-blue-dark hover:text-orange-primary text-lg font-semibold underline">
            Ver Histórico de Desafios
          </Link>
        </section>

        <div className="text-center mt-8">
          <button
            onClick={() => signOut({ callbackUrl: '/' })}
            className="bg-red-500 hover:bg-red-600 text-white font-bold py-2 px-4 rounded-lg transition duration-300 shadow-md"
          >
            Sair
          </button>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Dashboard;