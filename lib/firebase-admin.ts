import * as admin from "firebase-admin";
import { Buffer } from "buffer"; // Importar Buffer para ambiente Node.js

if (!admin.apps.length) {
  try {
    // Decodifica a string Base64 para JSON
    const serviceAccountJson = Buffer.from(
      process.env.FIREBASE_ADMIN_SA_KEY_BASE64 as string,
      "base64"
    ).toString("utf8");
    // Parseia a string JSON para um objeto JavaScript
    const serviceAccount = JSON.parse(serviceAccountJson);

    admin.initializeApp({
      // Usa o objeto de credenciais decodificado diretamente
      credential: admin.credential.cert(serviceAccount),
    });
    console.log("Firebase Admin SDK inicializado com sucesso.");
  } catch (error) {
    console.error("Erro ao inicializar Firebase Admin SDK:", error);
    // Em caso de erro, você pode querer lançar o erro ou lidar com ele de forma diferente
  }
}

const adminDb = admin.firestore();

export { adminDb };
