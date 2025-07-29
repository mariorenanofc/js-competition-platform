import React from "react";
import Head from "next/head";

interface AuthLayoutProps {
  children: React.ReactNode;
  title: string;
}

const AuthLayout: React.FC<AuthLayoutProps> = ({ children, title }) => {
  return (
    <div className="min-h-screen flex flex-col justify-center items-center bg-gray-light py-12">
      <Head>
        <title>{title} | JS Competition</title>
      </Head>
      <div className="bg-white p-8 rounded-lg shadow-xl w-full max-w-md">
        {children}
      </div>
    </div>
  );
};

export default AuthLayout;
