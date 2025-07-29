import React, { useState } from "react"; // Importar useState
import Link from "next/link";
import Image from "next/image";

const Header: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false); // Estado para controlar a abertura do menu

  return (
    <header className="bg-blue-dark text-white p-4 shadow-md relative z-10">
      {" "}
      {/* z-10 para garantir que o menu fique sobre o conteúdo */}
      <div className="container mx-auto flex justify-between items-center">
        {/* Logo */}
        <Link href="/" className="flex items-center space-x-2">
          <Image
            src="/next.svg"
            alt="Plataforma de Competição Logo"
            width={40}
            height={40}
          />
          <span className="text-2xl font-bold text-orange-primary whitespace-nowrap">
            JS Competition
          </span>
        </Link>

        {/* Botão do Menu Hambúrguer (Visível apenas em telas pequenas) */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="sm:hidden text-white focus:outline-none focus:ring-2 focus:ring-orange-primary p-2 rounded"
          aria-label="Toggle navigation"
        >
          {isOpen ? (
            // Ícone de fechar (X)
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M6 18L18 6M6 6l12 12"
              ></path>
            </svg>
          ) : (
            // Ícone de hambúrguer
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M4 6h16M4 12h16m-7 6h7"
              ></path>
            </svg>
          )}
        </button>

        {/* Navegação Principal (Escondida em mobile por padrão, mostrada em sm:, ou quando o menu está aberto) */}
        <nav
          className={`
            ${isOpen ? "block" : "hidden"}
            absolute top-full left-0 w-full bg-blue-dark sm:relative sm:block sm:w-auto
            transition-all duration-300 ease-in-out
          `}
        >
          <ul className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-6 py-4 sm:py-0 text-center">
            <li>
              <Link
                href="/dashboard"
                className="block hover:text-orange-primary transition-colors py-2 sm:py-0"
                onClick={() => setIsOpen(false)}
              >
                Dashboard
              </Link>
            </li>
            <li>
              <Link
                href="/leaderboard"
                className="block hover:text-orange-primary transition-colors py-2 sm:py-0"
                onClick={() => setIsOpen(false)}
              >
                Leaderboard
              </Link>
            </li>
            <li>
              <Link
                href="/login"
                className="block hover:text-orange-primary transition-colors py-2 sm:py-0"
                onClick={() => setIsOpen(false)}
              >
                Login
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
};

export default Header;
