// pages/tutor/challenges/index.tsx
import React, { useState, useEffect } from "react"; // Importar useState e useEffect
import Head from "next/head";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Link from "next/link";
import { useSession } from "next-auth/react";
// *** CERTIFIQUE-SE DE QUE ConfirmationDialog ESTÁ IMPORTADO CORRETAMENTE ***
import ConfirmationDialog from "@/components/common/ConfirmationDialog";

// Interfaces (mantenha como estão, elas estão ok)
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
  type: "multiple_choice" | "code_challenge";
  questions: ChallengeQuestion[];
  // releaseDate e dueDate podem vir como Date ou Firestore Timestamp da API,
  // mas serão convertidos para string para exibição local no front.
  releaseDate: string | Date;
  dueDate: string | Date;
  status: "draft" | "published" | "archived";
  createdBy: string;
  createdAt: string | Date;
  lastEditedAt: string | Date;
  sourceFileUrl?: string | null;
}

const ChallengeListPage: React.FC = () => {
  const { data: session, status: sessionStatus } = useSession();
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null); // Mensagens de sucesso/erro

  // *** ESTADOS PARA O DIÁLOGO (JÁ ESTAVAM AQUI, APENAS RECONFIRMANDO) ***
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [challengeToDelete, setChallengeToDelete] = useState<{
    id: string;
    title: string;
  } | null>(null);
  // *** FIM ESTADOS ***

  // Função para buscar os desafios (reutilizável)
  const fetchChallenges = async () => {
    setLoading(true);
    setError(null);
    setMessage(null); // Limpa mensagem ao recarregar
    try {
      const response = await fetch("/api/challenges", {
        method: "GET",
        headers: { "Content-Type": "application/json" },
      });

      const data = await response.json();

      if (response.ok) {
        // Mapeia e formata os desafios para exibição, convertendo datas
        const formattedChallenges = data.challenges.map(
          (challenge: Challenge) => ({
            ...challenge,
            // Converte objetos Date ou Firestore Timestamps para string formatada
            releaseDate:
              challenge.releaseDate instanceof Date
                ? challenge.releaseDate.toLocaleDateString("pt-BR")
                : new Date(challenge.releaseDate).toLocaleDateString("pt-BR"),
            dueDate:
              challenge.dueDate instanceof Date
                ? challenge.dueDate.toLocaleDateString("pt-BR")
                : new Date(challenge.dueDate).toLocaleDateString("pt-BR"),
            createdAt:
              challenge.createdAt instanceof Date
                ? challenge.createdAt.toLocaleDateString("pt-BR")
                : new Date(challenge.createdAt).toLocaleDateString("pt-BR"),
            lastEditedAt:
              challenge.lastEditedAt instanceof Date
                ? challenge.lastEditedAt.toLocaleDateString("pt-BR")
                : new Date(challenge.lastEditedAt).toLocaleDateString("pt-BR"),
          })
        );
        setChallenges(formattedChallenges);
      } else {
        setError(data.message || "Erro ao buscar desafios.");
        console.error("Erro ao buscar desafios:", data);
      }
    } catch (err) {
      setError("Erro de rede ao buscar desafios.");
      console.error("Erro de rede:", err);
    } finally {
      setLoading(false);
    }
  };

  // Efeito para buscar desafios ao carregar a página e quando a sessão muda
  // A função fetchChallenges não precisa de shouldRefetch, pois o router.push já força uma nova montagem da página
  // Ou podemos adicionar shouldRefetch se o router.push não forçar reload completo (para Next.js mais antigos)
  useEffect(() => {
    if (sessionStatus === "authenticated" && session?.user?.role === "tutor") {
      fetchChallenges();
    }
  }, [sessionStatus, session]); // Removido shouldRefetch, pois não o vemos mais na lógica de save.

  // *** FUNÇÕES PARA O DIÁLOGO DE EXCLUSÃO ***
  // Handler para abrir o diálogo de exclusão
  const openDeleteDialog = (challengeId: string, challengeTitle: string) => {
    setChallengeToDelete({ id: challengeId, title: challengeTitle });
    setIsDeleteDialogOpen(true); // Abre o diálogo
  };

  // Handler para fechar o diálogo de exclusão
  const closeDeleteDialog = () => {
    setIsDeleteDialogOpen(false);
    setChallengeToDelete(null); // Limpa o desafio a ser excluído
    setMessage(null); // Limpa qualquer mensagem de feedback ao fechar
  };

  // Handler que faz a exclusão APÓS CONFIRMAÇÃO no diálogo
  const handleConfirmDelete = async () => {
    if (!challengeToDelete) return; // Garante que há um desafio para excluir

    closeDeleteDialog(); // Fecha o diálogo imediatamente

    setLoading(true); // Exibe loading enquanto exclui
    setMessage(null); // Limpa mensagens anteriores
    try {
      const response = await fetch(`/api/challenges/${challengeToDelete.id}`, {
        method: "DELETE", // Chama a API DELETE para o ID específico
      });

      if (response.ok) {
        setMessage(
          `Desafio "${challengeToDelete.title}" excluído com sucesso!`
        );
        // Atualiza a lista localmente removendo o desafio excluído
        setChallenges((prev) =>
          prev.filter((c) => c.id !== challengeToDelete.id)
        );
      } else {
        const errorData = await response.json();
        setMessage(
          `Erro ao excluir desafio: ${errorData.message || "Ocorreu um erro."}`
        );
        console.error("Erro detalhado ao excluir:", errorData);
      }
    } catch (err) {
      setMessage("Erro de rede ao excluir desafio.");
      console.error("Erro de rede:", err);
    } finally {
      setLoading(false); // Remove loading
      setChallengeToDelete(null); // Limpa o estado após a operação
    }
  };
  // *** FIM DAS FUNÇÕES PARA DIÁLOGO ***

  // Renderização condicional para estados de carregamento e acesso
  if (sessionStatus === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-light text-blue-dark">
        Carregando página...
      </div>
    );
  }

  if (session?.user?.role !== "tutor") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-red-100 text-red-700 flex-col">
        <p className="text-xl font-bold mb-4">Acesso negado.</p>
        <p className="mb-4">
          Você não tem permissão de tutor para acessar esta página.
        </p>
        <Link href="/dashboard" className="ml-4 text-blue-dark underline">
          Ir para Dashboard
        </Link>
      </div>
    );
  }

  // Conteúdo principal da página de listagem de desafios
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
          Aqui você poderá ver, editar e gerenciar todos os desafios da
          competição.
        </p>

        <div className="text-center mb-8">
          <Link
            href="/tutor/challenges/create"
            className="bg-orange-primary hover:bg-orange-600 text-white font-bold py-2 px-4 rounded-lg transition duration-300 shadow-md"
          >
            Criar Novo Desafio
          </Link>
        </div>

        {message && ( // Exibe mensagens de sucesso/erro
          <div
            className={`p-3 rounded-lg text-white mb-6 ${
              message.includes("sucesso") ? "bg-green-500" : "bg-red-500"
            }`}
          >
            {message}
          </div>
        )}

        {loading && (
          <p className="text-center text-blue-dark">Carregando desafios...</p>
        )}
        {error && <p className="text-center text-red-500">Erro: {error}</p>}

        {/* Renderiza a tabela ou a mensagem de "Nenhum desafio" */}
        {!loading && !error && challenges.length === 0 ? (
          <div className="mt-8 p-4 bg-white rounded-lg shadow-md text-center">
            <p className="text-gray-600">
              Nenhum desafio encontrado. Crie um novo para começar!
            </p>
          </div>
        ) : (
          !loading &&
          challenges.length > 0 && (
            <div className="mt-8 p-4 bg-white rounded-lg shadow-md overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th
                      scope="col"
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                    >
                      Título
                    </th>
                    <th
                      scope="col"
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                    >
                      Tipo
                    </th>
                    <th
                      scope="col"
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                    >
                      Status
                    </th>
                    <th
                      scope="col"
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                    >
                      Publicação
                    </th>
                    <th
                      scope="col"
                      className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                    >
                      Prazo
                    </th>
                    <th scope="col" className="relative px-6 py-3">
                      <span className="sr-only">Ações</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {challenges.map((challenge) => (
                    <tr key={challenge.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-blue-dark">
                        {challenge.title}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {challenge.type === "multiple_choice"
                          ? "Múltipla Escolha"
                          : "Desafio de Código"}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <span
                          className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            challenge.status === "published"
                              ? "bg-green-100 text-green-800"
                              : challenge.status === "draft"
                              ? "bg-yellow-100 text-yellow-800"
                              : "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {challenge.status.charAt(0).toUpperCase() +
                            challenge.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {challenge.releaseDate}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {challenge.dueDate}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <Link
                          href={`/tutor/challenges/${challenge.id}`}
                          className="text-orange-primary hover:text-orange-600 mr-4"
                        >
                          Editar
                        </Link>
                        {/* *** CHAMADA PARA ABRIR O DIÁLOGO DE EXCLUSÃO *** */}
                        <button
                          onClick={() =>
                            openDeleteDialog(challenge.id, challenge.title)
                          }
                          className="text-red-500 hover:text-red-600"
                        >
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

      {/* *** RENDERIZAÇÃO DO COMPONENTE DE DIÁLOGO *** */}
      {challengeToDelete && ( // Só renderiza se houver um desafio para excluir
        <ConfirmationDialog
          isOpen={isDeleteDialogOpen}
          title="Confirmar Exclusão"
          message={`Você tem certeza que deseja excluir o desafio "${challengeToDelete.title}"? Esta ação não pode ser desfeita.`}
          onConfirm={handleConfirmDelete}
          onCancel={closeDeleteDialog}
          confirmText="Excluir"
          cancelText="Cancelar"
        />
      )}
      {/* *** FIM RENDERIZAÇÃO DO COMPONENTE DE DIÁLOGO *** */}
    </div>
  );
};

export default ChallengeListPage;
