// middleware.ts
import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  async function middleware(req) { // Marque a função como async para usar await
    console.log("--- Middleware Executado ---");
    console.log("Caminho da Requisição:", req.nextUrl.pathname);
    console.log("Token de Sessão (req.nextauth.token):", req.nextauth.token ? "Existe" : "Não existe");
    console.log("Role em middleware:", req.nextauth.token?.role || "Não definida");

    const token = req.nextauth.token;
    const pathname = req.nextUrl.pathname;

    // --- Lógica de Redirecionamento Personalizada ---

    // 1. Redirecionar usuário logado da página inicial e de login para o dashboard
    if ((pathname === "/" || pathname === "/login") && token) {
      console.log(`Usuário logado tentando acessar ${pathname}. Redirecionando para /dashboard.`);
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }

    // Define os caminhos que são acessíveis publicamente (mesmo sem login).
    const publicExactPaths = new Set([
      "/",
      "/login",
      "/leaderboard",
      "/access-denied",    // Acesso negado também é público
      "/unauthenticated"   // Página de não autenticado também é pública
    ]);

    const publicPrefixPaths = [
      "/api/auth",
      "/_next",
      "/favicon.ico",
      "/vercel.svg",
      "/next.svg",
      "/api/leaderboard", // API do leaderboard é pública
    ];

    // Verifica se a rota atual é estritamente pública
    let isPublicPath = publicExactPaths.has(pathname) ||
                       publicPrefixPaths.some(prefix => pathname.startsWith(prefix));

    // 2. Lógica para rotas protegidas
    if (!isPublicPath) {
      // Se não é uma rota pública, exige autenticação
      if (!token) {
        console.log(`Usuário não autenticado tentando acessar ${pathname}. Redirecionando para /unauthenticated.`);
        return NextResponse.redirect(new URL("/unauthenticated", req.url));
      }

      // Se é uma rota /tutor e o usuário não é tutor
      if (pathname.startsWith("/tutor") && token?.role !== 'tutor') {
        console.log(`Usuário logado (${token.name}, role: ${token.role}) sem permissão de tutor tentando acessar ${pathname}. Redirecionando para /access-denied.`);
        return NextResponse.redirect(new URL("/access-denied", req.url));
      }

      // Se o usuário está logado e é tutor (ou tem a role correta para a rota)
      // A requisição pode prosseguir para o componente da página.
      console.log(`Usuário logado e autorizado (${token.name}, role: ${token.role}) para ${pathname}. Permitindo acesso.`);
      return NextResponse.next();
    }

    // Se é uma rota pública e não houve redirecionamento acima
    console.log("Middleware: Caminho público. Requisição continua.");
    return NextResponse.next();
  },
  {
    // O 'callbacks.authorized' ainda é necessário, mas a maior parte da lógica
    // de redirecionamento customizado será na função 'middleware' principal.
    // 'authorized' ainda pode ser útil para verificações finais ou como fallback.
    callbacks: {
      authorized: ({ token, req }) => {
        // Para simplificar, como a lógica de redirecionamento personalizada está
        // na função 'middleware' principal, este callback pode ser mais simples
        // ou mesmo retornar true na maioria dos casos se o middleware já resolveu.
        // No entanto, é boa prática mantê-lo para a verificação básica de token
        // para rotas não tratadas especificamente.
        // Se a rota já foi tratada acima com um redirect, este código não será alcançado.
        // Se não foi tratada e é privada, apenas verifica se há token.
        console.log("--- authorized callback (fallback) Executado ---");
        console.log("Caminho em authorized:", req.nextUrl.pathname);
        console.log("Token em authorized:", token ? "Existe" : "Não existe");

        // Permite que todas as rotas públicas que não foram redirecionadas sigam
        const publicExactPathsInAuthorized = new Set([
          "/",
          "/login",
          "/leaderboard",
          "/access-denied",
          "/unauthenticated"
        ]);
        const publicPrefixPathsInAuthorized = [
          "/api/auth",
          "/_next",
          "/favicon.ico",
          "/vercel.svg",
          "/next.svg",
          "/api/leaderboard",
        ];

        let isPublicPathCheck = publicExactPathsInAuthorized.has(req.nextUrl.pathname) ||
                                publicPrefixPathsInAuthorized.some(prefix => req.nextUrl.pathname.startsWith(prefix));

        if (isPublicPathCheck) {
            return true; // É uma rota pública, permite acesso.
        }

        // Para rotas privadas não tratadas no middleware principal, apenas requer token
        return !!token;
      },
    },
    pages: {
      signIn: '/login', // Fallback, mas a maioria dos redirecionamentos será personalizada
    },
  }
);

export const config = {
  matcher: ['/:path*'], // Aplica o middleware a todas as rotas
};