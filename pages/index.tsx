import React from "react";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Head from "next/head";
import Link from "next/link";
import Image from "next/image";

const Home: React.FC = () => {
  return (
    <div className="flex flex-col min-h-screen">
      <Head>
        <title>Bem-vindo | Plataforma de Competição JS</title>
        <meta
          name="description"
          content="Plataforma web interativa para competição de programação JavaScript entre alunos do ensino médio."
        />
      </Head>

      <Header />

      <main className="flex-grow container mx-auto px-4 py-8 flex flex-col items-center justify-center text-center">
        {/* Títulos e Parágrafos Responsivos */}
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-blue-dark mb-4 px-2">
          {" "}
          {/* Ajuste de tamanho de fonte */}
          Gamifique seu Aprendizado de JavaScript!
        </h1>
        <p className="text-md sm:text-lg md:text-xl text-gray-dark mb-8 max-w-2xl px-2">
          {" "}
          {/* Ajuste de tamanho de fonte */}
          Participe de desafios emocionantes, acumule pontos e mostre suas
          habilidades em programação JavaScript.
        </p>
        <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4 w-full max-w-sm sm:max-w-none px-2">
          {" "}
          {/* Botões empilhados em mobile, lado a lado em desktop */}
          <Link
            href="/login"
            className="bg-orange-primary hover:bg-orange-600 text-white font-bold py-3 px-6 rounded-lg transition duration-300 text-lg shadow-md w-full sm:w-auto"
          >
            Começar Agora
          </Link>
          <Link
            href="/leaderboard"
            className="bg-gray-dark hover:bg-gray-700 text-white font-bold py-3 px-6 rounded-lg transition duration-300 text-lg shadow-md w-full sm:w-auto"
          >
            Ver Leaderboard
          </Link>
        </div>
        <div className="mt-12 text-gray-dark text-sm px-2">
          <p>
            Incentivando o desempenho e identificando talentos em programação.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default Home;
