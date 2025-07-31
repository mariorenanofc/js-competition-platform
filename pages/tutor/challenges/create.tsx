// pages/tutor/challenges/create.tsx
import React from 'react';
import Head from 'next/head';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import ChallengeForm from '@/components/tutor/ChallengeForm'; // Importe o ChallengeForm

const CreateChallengePage: React.FC = () => {
  return (
    <div className="flex flex-col min-h-screen bg-gray-light">
      <Head>
        <title>Criar Desafio | Painel do Tutor</title>
      </Head>

      <Header />

      <main className="flex-grow container mx-auto px-4 py-8">
        <ChallengeForm /> {/* Renderiza o formulário de criação de desafio */}
      </main>

      <Footer />
    </div>
  );
};

export default CreateChallengePage;