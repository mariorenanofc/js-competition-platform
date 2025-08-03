// pages/access-denied.tsx
import Head from 'next/head';
import Link from 'next/link';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useSession } from 'next-auth/react'; // Para verificar se o usuário está logado

const AccessDeniedPage = () => {
  const { data: session } = useSession();

  return (
    <div className="min-h-screen flex flex-col bg-gray-900 text-white">
      <Head>
        <title>Acesso Negado - Plataforma de Competição JavaScript</title>
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <Header />
      <main className="flex-grow container mx-auto px-4 py-8 flex flex-col items-center justify-center text-center">
        <h1 className="text-5xl font-bold text-red-500 mb-4">Acesso Negado!</h1>
        <p className="text-xl text-gray-300 mb-6">
          Você não tem permissão para acessar esta página.
        </p>
        {session ? (
          <p className="text-lg text-gray-400 mb-8">
            Parece que você está logado como *{session.user?.name}*.
            Verifique se esta conta possui as permissões necessárias.
          </p>
        ) : (
          <p className="text-lg text-gray-400 mb-8">
            Você precisa estar logado com uma conta autorizada para acessar esta área.
          </p>
        )}

        <div className="space-x-4">
          {session ? (
            <Link href="/dashboard" className="bg-primary-500 hover:bg-primary-600 text-white font-bold py-3 px-6 rounded-lg transition duration-300">
              Ir para o Dashboard
            </Link>
          ) : (
            <Link href="/login" className="bg-primary-500 hover:bg-primary-600 text-white font-bold py-3 px-6 rounded-lg transition duration-300">
              Fazer Login
            </Link>
          )}
          <Link href="/" className="bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-6 rounded-lg transition duration-300">
            Página Inicial
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default AccessDeniedPage;