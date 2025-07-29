import NextAuth from "next-auth";
import GoogleProvider, { GoogleProfile } from "next-auth/providers/google";
import { adminDb } from "../../../lib/firebase-admin";
import * as admin from "firebase-admin"; // Adicionado para acessar o namespace 'admin' para FieldValue
// Mantenho as importações para referência de tipo, se necessário em outras partes.
import { doc, getDoc, setDoc } from "firebase/firestore"; // Mantido para definição de tipo 'DocumentReference' e 'QuerySnapshot'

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
              // Correção aqui: Acessar FieldValue através do namespace admin.firestore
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
    async session({ session, token }) {
      if (token.sub) {
        session.user.id = token.sub as string;
      } else {
        console.error(
          "Erro no callback session: 'token.sub' (user ID) é undefined."
        );
        session.user.id = session.user.id || "";
      }

      const userRef = adminDb.collection("users").doc(session.user.id);
      const userSnap = await userRef.get();
      if (userSnap.exists) {
        session.user.role = userSnap.data()?.role;
      }
      return session;
    },
    async jwt({ token, user, account }) {
      if (account) {
        token.accessToken = account.access_token;
        token.idToken = account.id_token;
      }
      return token;
    },
  },
  pages: {
    signIn: "/login",
  },
  secret: process.env.NEXTAUTH_SECRET,
});
