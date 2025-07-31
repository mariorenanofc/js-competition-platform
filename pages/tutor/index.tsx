import React from "react";
import Head from "next/head";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { useSession } from "next-auth/react"; // Para exibir info do tutor
import Link from "next/link";

const TutorDashboard: React.FC = () => {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-light text-blue-dark">
        Carregando painel do tutor...
      </div>
    );
  }

  // IMPORTANTE: Futuramente, você precisará adicionar lógica aqui (ou no middleware)
  // para garantir que APENAS usuários com role 'tutor' acessem esta página.
  // Por enquanto, qualquer usuário logado poderá acessar se a rota não estiver protegida por role.
  if (session?.user?.role !== "tutor") {
    // Redireciona se não for tutor. Pode ser para uma página de "acesso negado"
    // ou para o dashboard do aluno, dependendo da UX.
    // Por enquanto, um aviso simples.
    return (
      <div className="min-h-screen flex items-center justify-center bg-red-100 text-red-700">
        Acesso negado. Você não tem permissão de tutor.
        <Link href="/dashboard" className="ml-4 text-blue-dark underline">
          Ir para Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-gray-light">
      <Head>
        <title>Painel do Tutor | JS Competition</title>
      </Head>

      <Header />

      <main className="flex-grow container mx-auto px-4 py-8">
        <h1 className="text-4xl font-bold text-blue-dark mb-6 text-center">
          Bem-vindo ao Painel do Tutor, {session?.user?.name || "Tutor"}!
        </h1>

        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Link
            href="/tutor/challenges/create"
            className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow duration-200 flex flex-col items-center justify-center text-center"
          >
            <span className="text-5xl text-orange-primary mb-3">➕</span>
            <h2 className="text-xl font-semibold text-blue-dark">
              Criar Novo Desafio
            </h2>
            <p className="text-gray-dark text-sm mt-1">
              Gerar perguntas via IA ou criar manualmente.
            </p>
          </Link>

          <Link
            href="/tutor/challenges"
            className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow duration-200 flex flex-col items-center justify-center text-center"
          >
            <span className="text-5xl text-blue-dark mb-3">📝</span>
            <h2 className="text-xl font-semibold text-blue-dark">
              Gerenciar Desafios
            </h2>
            <p className="text-gray-dark text-sm mt-1">
              Ver, editar ou arquivar desafios existentes.
            </p>
          </Link>

          <Link
            href="/tutor/users"
            className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow duration-200 flex flex-col items-center justify-center text-center"
          >
            <span className="text-5xl text-blue-dark mb-3">👥</span>
            <h2 className="text-xl font-semibold text-blue-dark">
              Gerenciar Alunos
            </h2>
            <p className="text-gray-dark text-sm mt-1">
              Ver e gerenciar perfis de alunos.
            </p>
          </Link>
        </section>

        {/* Adicione outras seções para relatórios, configurações, etc. */}
      </main>

      <Footer />
    </div>
  );
};

export default TutorDashboard;
