// pages/api/ia/generate-questions.ts
import type { NextApiRequest, NextApiResponse } from "next";
import formidable from "formidable"; // Para lidar com upload de arquivos
import fs from "fs"; // Node.js File System para ler o arquivo temporário
import { getSession } from "next-auth/react"; // Para proteger a API Route

// Importações para processamento de arquivo:
// Certifique-se de que estes pacotes estão instalados:
// npm install pdf-parse mammoth @types/pdf-parse
// (Lembre-se que @types/mammoth não existe e não deve ser instalado)
import pdfParse from 'pdf-parse';
import mammoth from 'mammoth';

// Configuração para desabilitar o body parser padrão do Next.js,
// pois 'formidable' cuidará do parsing do corpo da requisição.
export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // 1. Verifique o método da requisição e a autenticação do tutor
  if (req.method !== "POST") {
    return res.status(405).json({ message: "Method Not Allowed" });
  }

  const session = await getSession({ req });
  if (!session || session.user?.role !== "tutor") {
    return res
      .status(403)
      .json({ message: "Forbidden: Only tutors can generate questions." });
  }

  // 2. Processa o upload do arquivo usando 'formidable'
  const form = formidable({});
  let fields: formidable.Fields, files: formidable.Files;

  try {
    [fields, files] = await form.parse(req);
  } catch (err) {
    console.error("Erro ao processar dados do formulário:", err);
    return res.status(500).json({ message: "Error parsing form data." });
  }

  const uploadedFile = files.file?.[0];
  if (!uploadedFile) {
    return res.status(400).json({ message: "No file uploaded." });
  }

  let fileContent = "";
  const filePath = uploadedFile.filepath;
  const fileExtension = uploadedFile.originalFilename
    ?.split(".")
    .pop()
    ?.toLowerCase();

  // 3. Extrai o texto do arquivo (AGORA COM BIBLIOTECAS REAIS PARA PDF/DOCX)
  try {
    if (fileExtension === "txt" || fileExtension === "md") {
      fileContent = fs.readFileSync(filePath, "utf8");
    } else if (fileExtension === "pdf") {
      const dataBuffer = fs.readFileSync(filePath);
      const data = await pdfParse(dataBuffer);
      fileContent = data.text;
      console.log("Processamento de PDF concluído.");
    } else if (fileExtension === "docx") {
      const result = await mammoth.extractRawText({ path: filePath });
      fileContent = result.value;
      console.log("Processamento de DOCX concluído.");
    } else {
      return res.status(400).json({
        message: "Tipo de arquivo não suportado. Apenas TXT/MD/PDF/DOCX são suportados.",
      });
    }

    if (!fileContent || fileContent.trim().length < 50) {
      return res.status(400).json({
        message: "Não foi possível extrair texto suficiente do arquivo, ou o arquivo é muito curto.",
      });
    }
  } catch (error: any) { // 'any' para capturar o tipo de erro mais genérico
    console.error("Erro ao extrair conteúdo do arquivo:", error);
    return res.status(500).json({ message: `Falha ao extrair conteúdo do arquivo: ${error.message || 'Erro desconhecido'}.` });
  } finally {
    // É uma boa prática remover o arquivo temporário após o processamento
    fs.unlink(filePath, (err) => {
      if (err) console.error("Erro ao deletar arquivo temporário:", err);
    });
  }

  // 4. Chamar a Google Gemini API para gerar perguntas (COM FETCH DIRETO, MODELO gemini-2.0-flash)
  try {
    const geminiApiKey = process.env.GEMINI_API_KEY;
    if (!geminiApiKey) {
      return res.status(500).json({ message: "GEMINI_API_KEY não configurada." });
    }

    // A URL da API e o modelo (gemini-2.0-flash) - EXATAMENTE como no seu outro projeto funcional
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiApiKey}`;

    const prompt = `Com base no seguinte conteúdo da aula de JavaScript, crie 3 perguntas de múltipla escolha com 4 alternativas cada.
As perguntas devem ser relevantes para alunos do ensino médio e ter uma única resposta correta.
Formate a saída EXATAMENTE como um array de objetos JSON, onde cada objeto tem 'questionText' (string), 'options' (array de strings, ex: ['A) Opção 1', 'B) Opção 2']), e 'correctAnswer' (string, a letra da alternativa correta, ex: 'A'). Não inclua texto explicativo antes ou depois do JSON.
Conteúdo da aula: \n\n${fileContent}`;

    const payload = {
      contents: [{ role: "user", parts: [{ text: prompt }] }],
    };

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const result = await response.json();

    let responseText = "";
    if (
      result.candidates &&
      result.candidates.length > 0 &&
      result.candidates[0].content &&
      result.candidates[0].content.parts &&
      result.candidates[0].content.parts.length > 0
    ) {
      responseText = result.candidates[0].content.parts[0].text;
    } else {
      console.error("Resposta inesperada da IA ou erro da API:", result);
      return res
        .status(500)
        .json({ message: "IA não retornou um formato esperado ou erro da API.", raw: result });
    }

    console.log(
      "Debug: Resposta Bruta da IA (responseText) ANTES do Parse JSON:\n",
      responseText
    );

    // Remover o bloco de código Markdown se presente (mantido da correção anterior)
    const jsonBlockRegex = /```json\n([\s\S]*?)\n```/;
    const match = responseText.match(jsonBlockRegex);

    if (match && match[1]) {
      responseText = match[1];
    } else {
      responseText = responseText
        .replace(/^```json\s*\n/, "")
        .replace(/\n\s*```$/, "")
        .trim();
    }

    let questions;
    try {
      questions = JSON.parse(responseText);
      // Validação adicional da estrutura do JSON
      if (
        !Array.isArray(questions) ||
        questions.length === 0 ||
        !questions.every(
          (q: any) =>
            typeof q.questionText === "string" &&
            Array.isArray(q.options) &&
            q.options.every((opt: any) => typeof opt === "string") &&
            typeof q.correctAnswer === "string" &&
            q.correctAnswer.length === 1
        )
      ) {
        throw new Error("Formato JSON inválido ou incompleto da IA.");
      }
    } catch (parseError) {
      console.error(
        "Erro ao parsear JSON da IA ou formato inválido:",
        parseError
      );
      return res.status(500).json({
        message: "AI returned invalid JSON format. Raw output:",
        raw: responseText,
      });
    }

    res.status(200).json({ questions: questions });
  } catch (error: any) { // 'any' para capturar o tipo de erro mais genérico
    console.error("Error generating questions with AI (fetch call):", error);
    return res
      .status(500)
      .json({ message: `Falha ao gerar perguntas com IA: ${error.message || 'Erro desconhecido'}.` });
  }
} 