import { useEffect, useState } from "react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Head from "next/head";
// Importe useSession se você for implementar a proteção de rota baseada em sessão aqui
// import { useSession } from 'next-auth/react';
// Importe useRouter se você for redirecionar usuários não autorizados
// import { useRouter } from 'next/router';

interface ReportsSummary {
  totalUsers: number;
  totalChallenges: number;
  totalSubmissions: number;
}

const TutorReportsPage = () => {
  // const { data: session, status } = useSession(); // Para proteção de rota
  // const router = useRouter(); // Para redirecionar

  const [summary, setSummary] = useState<ReportsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Exemplo de proteção de rota básica no frontend (mas a principal deve ser no middleware.ts)
    // if (status === 'loading') return; // Aguarda o status da sessão
    // if (!session || session.user?.role !== 'tutor') {
    //   router.push('/login'); // Redireciona se não for tutor
    //   return;
    // }

    const fetchReportsSummary = async () => {
      try {
        const response = await fetch("/api/reports/summary");
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data: ReportsSummary = await response.json();
        setSummary(data);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    };

    fetchReportsSummary();
  }, []); // Adicionar [session, status, router] se for usar a proteção de rota no useEffect

  return (
    <div className="min-h-screen flex flex-col bg-gray-900 text-white">
      <Head>
        <title>Relatórios do Tutor - Plataforma de Competição JavaScript</title>
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <Header />
      <main className="flex-grow container mx-auto px-4 py-8">
        <h1 className="text-4xl font-bold text-center mb-10 text-primary-400">
          Relatórios do Tutor
        </h1>

        {/* Lembrete para proteção de rota */}
        {/* {status === 'loading' ? (
          <p className="text-center text-lg">Verificando permissões...</p>
        ) : !session || session.user?.role !== 'tutor' ? (
          <p className="text-center text-red-500 text-lg">Acesso negado. Você não tem permissão para visualizar esta página.</p>
        ) : ( */}
        <>
          {loading && (
            <p className="text-center text-lg">
              Carregando dados dos relatórios...
            </p>
          )}
          {error && (
            <p className="text-center text-red-500 text-lg">
              Erro ao carregar relatórios: {error}
            </p>
          )}

          {!loading && !error && summary && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
              <div className="bg-gray-800 rounded-lg shadow-lg p-6">
                <h2 className="text-2xl font-semibold text-primary-300 mb-2">
                  Total de Alunos
                </h2>
                <p className="text-5xl font-bold text-white">
                  {summary.totalUsers}
                </p>
              </div>
              <div className="bg-gray-800 rounded-lg shadow-lg p-6">
                <h2 className="text-2xl font-semibold text-primary-300 mb-2">
                  Total de Desafios
                </h2>
                <p className="text-5xl font-bold text-white">
                  {summary.totalChallenges}
                </p>
              </div>
              <div className="bg-gray-800 rounded-lg shadow-lg p-6">
                <h2 className="text-2xl font-semibold text-primary-300 mb-2">
                  Total de Submissões
                </h2>
                <p className="text-5xl font-bold text-white">
                  {summary.totalSubmissions}
                </p>
              </div>
            </div>
          )}
          {/* Você pode adicionar mais seções de relatórios aqui */}
        </>
        {/* )} */}
      </main>
      <Footer />
    </div>
  );
};

export default TutorReportsPage;
