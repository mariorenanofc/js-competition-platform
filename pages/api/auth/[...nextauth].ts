import NextAuth from "next-auth";
import GoogleProvider, { GoogleProfile } from "next-auth/providers/google";
import { adminDb } from "../../../lib/firebase-admin";
import * as admin from "firebase-admin";

// Custom type augmentation for NextAuth Session
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      image?: string;
      role: string;
    };
  }
}

// Para adicionar 'role' e 'id' ao tipo Token do NextAuth
declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: string;
  }
}

export default NextAuth({
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
      authorization: {
        params: {
          hd: process.env.NEXT_PUBLIC_ALLOWED_EMAIL_DOMAIN,
        },
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      if (!account || !profile) {
        console.error(
          "Erro no callback signIn: 'account' ou 'profile' estão faltando."
        );
        return false;
      }

      if (account.provider === "google") {
        const googleProfile = profile as GoogleProfile;
        const allowedDomain = process.env.NEXT_PUBLIC_ALLOWED_EMAIL_DOMAIN;

        if (
          allowedDomain &&
          googleProfile.hd &&
          googleProfile.hd !== allowedDomain
        ) {
          console.warn(
            `Tentativa de login bloqueada para ${googleProfile.email} de um domínio não autorizado: ${googleProfile.hd}`
          );
          return false;
        }

        try {
          const userFirestoreId = user.id;

          const userRef = adminDb.collection("users").doc(userFirestoreId);
          const userSnap = await userRef.get();

          if (!userSnap.exists) {
            await userRef.set({
              name: user.name,
              email: user.email,
              role: "student",
              totalPoints: 0,
              createdAt: admin.firestore.FieldValue.serverTimestamp(),
              lastChallengeCompletedAt: null,
            });
            console.log(
              `Novo usuário '${user.email}' criado no Firestore via Admin SDK com ID: ${userFirestoreId}.`
            );
          } else {
            await userRef.update({
              name: user.name,
              email: user.email,
            });
            console.log(
              `Usuário '${user.email}' atualizado no Firestore via Admin SDK com ID: ${userFirestoreId}.`
            );
          }
          return true;
        } catch (error) {
          console.error(
            "Erro ao salvar usuário no Firestore via Admin SDK:",
            error
          );
          return false;
        }
      }
      return false;
    },
    // *** MUDANÇA CRUCIAL AQUI: jwt callback para adicionar 'role' ***
    async jwt({ token, user }) {
      // 'user' está disponível apenas na primeira vez que o JWT é criado (após signIn)
      // ou quando o provedor Google retorna dados do usuário.
      if (user) {
        token.id = user.id; // Copia o ID do usuário para o token
        // Busca a role do usuário no Firestore e adiciona ao token
        const userRef = adminDb.collection("users").doc(user.id);
        const userSnap = await userRef.get();
        if (userSnap.exists) {
          token.role = userSnap.data()?.role;
        }
      }
      return token;
    },
    // *** MUDANÇA CRUCIAL AQUI: session callback para ler 'role' do token ***
    async session({ session, token }) {
      if (token.id) {
        session.user.id = token.id as string;
      } else if (token.sub) {
        // Fallback para compatibilidade
        session.user.id = token.sub as string;
      }
      if (token.role) {
        // Acessa a role que adicionamos no jwt callback
        session.user.role = token.role as string;
      }
      return session;
    },
    async redirect({ url, baseUrl }) {
      if (url === `${baseUrl}/login` || url.startsWith(`${baseUrl}/login?`)) {
        return `${baseUrl}/dashboard`;
      }
      if (
        url === `${baseUrl}/dashboard` ||
        url.startsWith(`${baseUrl}/dashboard?`)
      ) {
        return `${baseUrl}/dashboard`;
      }
      return url.startsWith(baseUrl) ? url : `${baseUrl}/dashboard`;
    },
  },
  pages: {
    signIn: "/login",
  },
  secret: process.env.NEXTAUTH_SECRET,
  debug: true, // Manter o debug ativo por enquanto
});
