import React from "react";
import { signIn } from "next-auth/react"; // Importar função signIn do NextAuth.js
import AuthLayout from "@/components/layout/AuthLayout";
import Head from "next/head";

const LoginPage: React.FC = () => {
  return (
    <AuthLayout title="Login">
      <Head>
        <title>Login | JS Competition</title>
      </Head>
      <div className="flex flex-col items-center">
        <h2 className="text-3xl font-bold text-blue-dark mb-6">
          Bem-vindo de Volta!
        </h2>
        <p className="text-gray-dark mb-8 text-center">
          Faça login para participar dos desafios de programação.
        </p>

        <button
          onClick={() => signIn("google")} // Chama a função signIn com o provedor 'google'
          className="bg-orange-primary hover:bg-orange-600 text-white font-bold py-3 px-6 rounded-lg transition duration-300 text-lg shadow-md flex items-center justify-center space-x-3"
        >
          {/* Opcional: Adicionar ícone do Google aqui */}
          <svg
            className="w-6 h-6"
            viewBox="0 0 24 24"
            fill="currentColor"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M12.24 10.23V14.15H18.57C18.27 15.93 17.26 17.38 15.86 18.35L15.84 18.37L19.46 21.05C21.78 19 23.14 15.92 23.14 12C23.14 7.6 19.53 3.99 15.14 3.99C12.18 3.99 9.58 5.73 8.01 8.28L8 8.28L4.41 5.59L4.39 5.61C2.33 8.35 1.14 10.97 1.14 12C1.14 15.07 2.45 17.65 4.54 19.4L8.13 16.7L8.15 16.68C9.57 17.69 11.23 18.36 12.98 18.36C15.88 18.36 18.31 16.92 19.58 14.77L19.58 14.75C20.62 13.06 21.24 11.53 21.24 10.23H12.24Z"
              fill="#EA4335"
            />
            <path
              d="M12.24 10.23V14.15H18.57C18.27 15.93 17.26 17.38 15.86 18.35L15.84 18.37L19.46 21.05C21.78 19 23.14 15.92 23.14 12C23.14 7.6 19.53 3.99 15.14 3.99C12.18 3.99 9.58 5.73 8.01 8.28L8 8.28L4.41 5.59L4.39 5.61C2.33 8.35 1.14 10.97 1.14 12C1.14 15.07 2.45 17.65 4.54 19.4L8.13 16.7L8.15 16.68C9.57 17.69 11.23 18.36 12.98 18.36C15.88 18.36 18.31 16.92 19.58 14.77L19.58 14.75C20.62 13.06 21.24 11.53 21.24 10.23H12.24Z"
              fill="#4285F4"
            />
            <path d="M12.24 14.15H18.57V10.23H12.24V14.15Z" fill="#34A853" />
            <path
              d="M12.24 3.99V10.23H23.14C23.14 7.6 19.53 3.99 15.14 3.99C12.18 3.99 9.58 5.73 8.01 8.28L8.15 8.28L4.41 5.59L4.39 5.61C2.33 8.35 1.14 10.97 1.14 12C1.14 15.07 2.45 17.65 4.54 19.4L8.13 16.7L8.15 16.68C9.57 17.69 11.23 18.36 12.98 18.36C15.88 18.36 18.31 16.92 19.58 14.77L19.58 14.75C20.62 13.06 21.24 11.53 21.24 10.23H12.24Z"
              fill="#FBBC04"
            />
          </svg>
          <span>Entrar com Google</span>
        </button>
      </div>
    </AuthLayout>
  );
};

export default LoginPage;
