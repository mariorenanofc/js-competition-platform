// middleware.ts
import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    console.log("--- Middleware Executado ---");
    console.log("Caminho da Requisição:", req.nextUrl.pathname);
    console.log("Token de Sessão (req.nextauth.token):", req.nextauth.token ? "Existe" : "Não existe");

    // Cenário 1: Usuário autenticado tenta acessar a página de login.
    if (req.nextUrl.pathname === "/login" && req.nextauth.token) {
      console.log("Usuário logado tentando acessar /login. Redirecionando para /dashboard.");
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }

    // Cenário 2: Usuário autenticado tenta acessar a página inicial (root '/').
    if (req.nextUrl.pathname === "/" && req.nextauth.token) {
      console.log("Usuário logado tentando acessar /. Redirecionando para /dashboard.");
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }

    console.log("Middleware: Requisição continua.");
    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        console.log("--- authorized callback Executado ---");
        console.log("Caminho em authorized:", req.nextUrl.pathname);
        console.log("Token em authorized:", token ? "Existe" : "Não existe");

        // Define os caminhos que são acessíveis publicamente.
        // Use um Set para buscas mais eficientes se a lista for muito grande.
        const publicExactPaths = new Set([
          "/",          // Página inicial exata
          "/login",     // Página de login exata
          // Adicione aqui qualquer outra rota pública EXATA (ex: /about, /contact)
        ]);

        // Define os prefixos de caminhos que são públicos (ex: todas as rotas de API do NextAuth.js)
        const publicPrefixPaths = [
          "/api/auth",  // Rotas internas do NextAuth.js
          "/_next",     // Arquivos internos do Next.js (static, image, etc.)
          "/favicon.ico", // Favicon
          "/vercel.svg",  // Imagens estáticas
          "/next.svg",    // Imagens estáticas
        ];

        // 1. Verifica se é um caminho público EXATO
        let isPublicPath = publicExactPaths.has(req.nextUrl.pathname);

        // 2. Se não for um caminho exato, verifica se começa com um prefixo público
        if (!isPublicPath) {
          isPublicPath = publicPrefixPaths.some(prefix => req.nextUrl.pathname.startsWith(prefix));
        }

        console.log("É caminho público?", isPublicPath);

        if (isPublicPath) {
          console.log("authorized: Caminho público. Permitindo acesso.");
          return true;
        }

        // Para todas as outras rotas (que não são públicas), exige que o token exista (usuário autenticado).
        const isAuthorized = !!token;
        console.log("authorized: Token existe?", isAuthorized);
        console.log("authorized: Retornando:", isAuthorized);
        return isAuthorized;
      },
    },
    pages: {
      signIn: '/login',
    },
  }
);

export const config = {
  // Este matcher fará com que o middleware seja executado para TODAS as rotas.
  // A lógica de quem pode acessar é tratada no 'authorized' callback.
  matcher: ['/:path*'],
};