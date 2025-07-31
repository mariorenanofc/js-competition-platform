// components/quiz/QuizForm.tsx
import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/router";
import { useSession } from "next-auth/react";

interface Question {
  questionText: string;
  options: string[];
  correctAnswer: string;
  points: number;
}

interface QuizFormProps {
  questions: Question[];
  challengeId: string;
}

const QuizForm: React.FC<QuizFormProps> = ({ questions, challengeId }) => {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState<number | null>(null);
  const [submissionMessage, setSubmissionMessage] = useState<string | null>(
    null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Medidas Anti-Cola (Frontend)
  // 1. Bloquear evento de cópia
  const handleCopy = useCallback((event: ClipboardEvent) => {
    alert("Atenção! A cópia de conteúdo não é permitida durante o desafio.");
    event.preventDefault(); // Impede a cópia
  }, []);

  // 2. Detecção de Print Screen e Overlay (Dissuasão)
  const applyObscuringOverlay = useCallback(() => {
    let overlay = document.getElementById("anti-cheat-overlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "anti-cheat-overlay";
      // Ajuste aqui: bg-black e bg-opacity-100 para cobrir completamente
      overlay.className =
        "fixed inset-0 bg-black bg-opacity-100 flex items-center justify-center text-white text-3xl font-bold animate-pulse z-50";
      overlay.innerText =
        "Atividade Suspeita Detectada! Sua ação foi registrada."; // Mensagem mais forte
      document.body.appendChild(overlay);
    }
  }, []);

  const removeObscuringOverlay = useCallback(() => {
    const overlay = document.getElementById("anti-cheat-overlay");
    if (overlay) {
      document.body.removeChild(overlay);
    }
  }, []);

  const handleKeyUp = useCallback(
    (event: KeyboardEvent) => {
      // Tenta detectar Print Screen e outras combinações comuns de captura de tela
      // Nota: A detecção de atalhos de SO como Win+Shift+S via JS é limitada por segurança do navegador.
      // Esta é uma medida dissuasiva.
      if (
        event.key === "PrintScreen" || // Tecla Print Screen
        event.keyCode === 44 || // keyCode para Print Screen
        (event.ctrlKey && event.shiftKey && event.key === "S") || // Ctrl+Shift+S (alguns navegadores/ferramentas)
        (event.altKey && event.key === "PrintScreen") // Alt+PrintScreen
      ) {
        console.warn("Tentativa de captura de tela detectada!");
        applyObscuringOverlay();
        setTimeout(removeObscuringOverlay, 3000); // Remove o overlay após 3 segundos
      }
    },
    [applyObscuringOverlay, removeObscuringOverlay]
  );

  useEffect(() => {
    document.addEventListener("copy", handleCopy);
    document.addEventListener("keyup", handleKeyUp);

    // Desabilita o menu de contexto (botão direito do mouse) para dificultar a cópia/inspeção
    const handleContextMenu = (event: MouseEvent) => {
      event.preventDefault();
      alert("O menu de contexto foi desabilitado durante o desafio.");
    };
    document.addEventListener("contextmenu", handleContextMenu);

    return () => {
      document.removeEventListener("copy", handleCopy);
      document.removeEventListener("keyup", handleKeyUp);
      document.removeEventListener("contextmenu", handleContextMenu); // Remover listener
      removeObscuringOverlay();
    };
  }, [handleCopy, handleKeyUp, removeObscuringOverlay]);

  const handleOptionChange = (questionIndex: number, optionLetter: string) => {
    setAnswers((prev) => ({
      ...prev,
      [questionIndex]: optionLetter,
    }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true); // Ativa o estado de envio

    // Verificação simples se todas as perguntas foram respondidas
    if (Object.keys(answers).length < questions.length) {
      setSubmissionMessage(
        "Por favor, responda a todas as perguntas antes de enviar."
      );
      setIsSubmitting(false);
      return;
    }

    const studentAnswers: Record<string, string> = {};
    questions.forEach((q, index) => {
      studentAnswers[index.toString()] = answers[index] || "";
    });

    try {
      const response = await fetch("/api/submissions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          challengeId: challengeId,
          answers: studentAnswers,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setSubmitted(true);
        setScore(data.scorePercentage);
        setSubmissionMessage(
          `Desafio enviado! Sua pontuação: ${data.scorePercentage.toFixed(
            2
          )}%. Pontos ganhos: ${data.totalPointsEarned}.`
        );
        console.log("Submissão bem-sucedida:", data);
        // Opcional: Redirecionar para uma página de resultado ou histórico
        // router.push(`/dashboard/history?submissionId=${data.submissionId}`);
      } else {
        setSubmissionMessage(
          `Erro ao enviar submissão: ${data.message || "Ocorreu um erro."}`
        );
        console.error("Erro na submissão:", data);
      }
    } catch (error) {
      setSubmissionMessage("Erro de rede ao enviar submissão.");
      console.error("Erro de rede:", error);
    } finally {
      setIsSubmitting(false); // Desativa o estado de envio
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 select-none">
      {" "}
      {/* select-none para anti-cola */}
      {questions.map((q, qIndex) => (
        <div key={qIndex} className="bg-gray-50 p-4 rounded-lg shadow-sm">
          <p className="font-medium text-lg text-blue-dark mb-3">
            {qIndex + 1}. {q.questionText}
          </p>
          <div className="space-y-2">
            {q.options.map((option, oIndex) => {
              const optionLetter = String.fromCharCode(65 + oIndex);
              return (
                <label
                  key={oIndex}
                  className="flex items-center text-gray-dark cursor-pointer"
                >
                  <input
                    type="radio"
                    name={`question-${qIndex}`}
                    value={optionLetter}
                    onChange={() => handleOptionChange(qIndex, optionLetter)}
                    checked={answers[qIndex] === optionLetter}
                    className="mr-2 text-orange-primary focus:ring-orange-primary"
                    disabled={submitted || isSubmitting}
                  />
                  <span className="select-none">{option}</span>
                </label>
              );
            })}
          </div>
        </div>
      ))}
      <button
        type="submit"
        className="w-full bg-orange-primary hover:bg-orange-600 text-white font-bold py-3 px-6 rounded-lg transition duration-300 shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
        disabled={submitted || Object.keys(answers).length < questions.length}
      >
        {submitted ? "Respostas Enviadas!" : "Enviar Respostas"}
      </button>
      {submitted && score !== null && (
        <div className="mt-6 text-center text-2xl font-bold">
          Sua Pontuação:{" "}
          <span className={score >= 70 ? "text-green-600" : "text-red-600"}>
            {score.toFixed(2)}%
          </span>
        </div>
      )}
    </form>
  );
};

export default QuizForm;
