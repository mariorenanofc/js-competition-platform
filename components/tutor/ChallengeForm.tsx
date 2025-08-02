// components/tutor/ChallengeForm.tsx
import React, { useState } from 'react';
import { useRouter } from 'next/router';
import Button from '@/components/ui/Button'; 
import Input from '@/components/ui/Input';   

// Interface para as perguntas geradas pela IA
interface GeneratedQuestion {
  questionText: string;
  options: string[];
  correctAnswer: string;
  points: number; // Para ser definido pelo tutor ou ter um default
}

// Interface para os dados do desafio (um subconjunto para o formulário)
interface ChallengeFormData {
  title: string;
  description: string;
  type: string; // Ex: 'multiple_choice'
  questions: GeneratedQuestion[];
  sourceFile?: File | null; // O arquivo a ser enviado
}

const ChallengeForm: React.FC = () => {
  const router = useRouter();
  const [formData, setFormData] = useState<ChallengeFormData>({
    title: '',
    description: '',
    type: 'multiple_choice', // Padrão
    questions: [],
    sourceFile: null,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [generatedQuestions, setGeneratedQuestions] = useState<GeneratedQuestion[]>([]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFormData(prev => ({ ...prev, sourceFile: e.target.files![0] }));
      setMessage(''); // Limpa mensagens anteriores
    }
  };

  const handleGenerateQuestions = async () => {
    if (!formData.sourceFile) {
      setMessage('Por favor, selecione um arquivo para gerar as perguntas.');
      return;
    }

    setIsLoading(true);
    setMessage('Gerando perguntas por IA...');
    setGeneratedQuestions([]); // Limpa perguntas anteriores

    const data = new FormData();
    data.append('file', formData.sourceFile);

    try {
      const response = await fetch('/api/ia/generate-questions', {
        method: 'POST',
        body: data, // FormData não precisa de 'Content-Type' no header, o navegador configura
      });

      const result = await response.json();

      if (response.ok) {
        setGeneratedQuestions(result.questions);
        setMessage('Perguntas geradas com sucesso! Revise e salve o desafio.');
      } else {
        setMessage(`Erro ao gerar perguntas: ${result.message || 'Ocorreu um erro desconhecido.'}`);
        console.error('Erro detalhado da IA:', result.raw || result); // Para depuração
      }
    } catch (error) {
      setMessage('Erro de rede ou servidor ao tentar gerar perguntas.');
      console.error('Erro:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Função para lidar com a mudança das perguntas geradas (tutor pode editar)
  const handleQuestionChange = (index: number, field: keyof GeneratedQuestion, value: any) => {
    const updatedQuestions = [...generatedQuestions];
    if (field === 'options' && typeof value === 'string') {
      // Para opções, dividimos a string por vírgula para simular entrada de array
      updatedQuestions[index][field] = value.split(',').map(s => s.trim());
    } else {
      updatedQuestions[index][field] = value;
    }
    setGeneratedQuestions(updatedQuestions);
  };

  // Função para lidar com a remoção de uma pergunta
  const handleRemoveQuestion = (index: number) => {
    setGeneratedQuestions(prev => prev.filter((_, i) => i !== index));
  };

  // Função para salvar o desafio completo no Firestore
  const handleSaveChallenge = async () => {
    if (!formData.title || !formData.description || generatedQuestions.length === 0) {
      setMessage('Título, descrição e pelo menos uma pergunta são obrigatórios para salvar.');
      return;
    }
    
    // Validação básica para garantir que cada pergunta tem um correctAnswer e points
    const questionsValid = generatedQuestions.every(q => 
      q.questionText && q.questionText.trim() !== '' && // Garante que não é apenas espaços
      q.options && Array.isArray(q.options) && q.options.length === 4 && q.options.every(opt => typeof opt === 'string' && opt.trim() !== '') &&
      q.correctAnswer && typeof q.correctAnswer === 'string' && q.correctAnswer.trim().length === 1 &&
      q.points !== undefined && typeof q.points === 'number' && q.points > 0 // Garante que pontos é um número > 0
    );

    if (!questionsValid) {
        setMessage('Por favor, revise todas as perguntas: texto, opções (4), resposta correta (letra) e pontos (>0) são obrigatórios.');
        return;
    }

    setIsLoading(true);
    setMessage('Salvando desafio...');

    try {
      const response = await fetch('/api/challenges', { // API para salvar desafio
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formData.title,
          description: formData.description,
          type: formData.type,
          questions: generatedQuestions,
          // releaseDate, dueDate, status são definidos na API Route
        }),
      });

      const result = await response.json();

      if (response.ok) {
        setMessage(`Desafio "${formData.title}" salvo com sucesso!`);
        // Opcional: Limpar formulário ou redirecionar
        setFormData({ // Limpa o formulário após o sucesso
            title: '', description: '', type: 'multiple_choice', questions: [], sourceFile: null
        });
        setGeneratedQuestions([]); // Limpa perguntas geradas
        router.push('/tutor/challenges'); // Redireciona para a lista de desafios (futuramente)
      } else {
        setMessage(`Erro ao salvar desafio: ${result.message || 'Ocorreu um erro desconhecido.'}`);
        console.error('Erro detalhado ao salvar:', result);
      }
    } catch (error) {
      setMessage('Erro de rede ou servidor ao salvar desafio.');
      console.error('Erro:', error);
    } finally {
      setIsLoading(false);
    }
  };


  return (
    <div className="bg-white p-8 rounded-lg shadow-xl max-w-4xl mx-auto">
      <h2 className="text-3xl font-bold text-blue-dark mb-6">Criar Novo Desafio</h2>

      <div className="space-y-4 mb-8">
        {/* Campos de Informação do Desafio */}
        <div>
          <label htmlFor="title" className="block text-gray-700 text-sm font-bold mb-2">
            Título do Desafio:
          </label>
          <Input
            id="title"
            type="text"
            value={formData.title}
            onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
            placeholder="Ex: Introdução ao JavaScript Avançado"
          />
        </div>
        <div>
          <label htmlFor="description" className="block text-gray-700 text-sm font-bold mb-2">
            Descrição do Desafio:
          </label>
          <textarea
            id="description"
            rows={3}
            value={formData.description}
            onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
            placeholder="Uma breve descrição sobre o conteúdo do desafio."
            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
          ></textarea>
        </div>

        {/* Upload de Arquivo para Geração de Perguntas */}
        <div>
          <label htmlFor="sourceFile" className="block text-gray-700 text-sm font-bold mb-2">
            Upload do Arquivo da Aula (PDF, DOCX, TXT):
          </label>
          <Input
            id="sourceFile"
            type="file"
            onChange={handleFileChange}
            accept=".pdf,.docx,.txt" // Tipos de arquivo aceitos
          />
          <p className="text-sm text-gray-500 mt-1">
            Envie o conteúdo da aula para a IA gerar perguntas.
          </p>
        </div>

        {/* Botão para Gerar Perguntas */}
        <Button
          onClick={handleGenerateQuestions}
          disabled={!formData.sourceFile || isLoading}
          className="bg-orange-primary hover:bg-orange-600 text-white font-bold py-2 px-4 rounded-lg"
        >
          {isLoading ? 'Gerando...' : 'Gerar Perguntas com IA'}
        </Button>
      </div>

      {message && (
        <div className={`p-3 rounded-lg text-white mb-6 ${isLoading ? 'bg-blue-500' : (message.includes('sucesso') ? 'bg-green-500' : 'bg-red-500')}`}>
          {message}
        </div>
      )}

      {/* Seção de Revisão de Perguntas Geradas */}
      {generatedQuestions.length > 0 && (
        <section className="mb-8">
          <h3 className="text-2xl font-semibold text-blue-dark mb-4">
            Perguntas Geradas (Revise e Edite)
          </h3>
          <div className="space-y-4">
            {generatedQuestions.map((q, index) => (
              <div key={index} className="bg-gray-50 p-4 rounded-lg shadow-sm border border-gray-200">
                <div className="flex justify-between items-center mb-3">
                    <p className="font-medium text-lg text-blue-dark">{index + 1}.</p>
                    <button onClick={() => handleRemoveQuestion(index)} className="text-red-500 hover:text-red-700 text-sm">Remover</button>
                </div>

                {/* Campo de Texto da Pergunta */}
                <div className="mb-3">
                    <label className="block text-gray-700 text-sm font-bold mb-1">Texto da Pergunta:</label>
                    <textarea
                        rows={2}
                        value={q.questionText}
                        onChange={(e) => handleQuestionChange(index, 'questionText', e.target.value)}
                        className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                    ></textarea>
                </div>

                {/* Campo de Opções */}
                <div className="mb-3">
                    <label className="block text-gray-700 text-sm font-bold mb-1">Opções (separadas por vírgula, ex: A) opção1, B) opção2):</label>
                    <textarea
                        rows={2}
                        value={q.options.join(', ')} // Exibe como string separada por vírgulas
                        onChange={(e) => handleQuestionChange(index, 'options', e.target.value)}
                        className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                    ></textarea>
                </div>

                {/* Campo de Resposta Correta e Pontos */}
                <div className="flex space-x-4 mb-3">
                    <div className="w-1/2">
                        <label className="block text-gray-700 text-sm font-bold mb-1">Resposta Correta (Letra):</label>
                        <Input
                            type="text"
                            value={q.correctAnswer}
                            onChange={(e) => handleQuestionChange(index, 'correctAnswer', e.target.value.toUpperCase())}
                            placeholder="Ex: C"
                            maxLength={1}
                        />
                    </div>
                    <div className="w-1/2">
                        <label className="block text-gray-700 text-sm font-bold mb-1">Pontos:</label>
                        <Input
                            type="number"
                            value={q.points}
                            onChange={(e) => handleQuestionChange(index, 'points', parseInt(e.target.value) || 0)}
                            placeholder="Ex: 1"
                        />
                    </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Botão para Salvar Desafio */}
      {generatedQuestions.length > 0 && (
        <Button
          onClick={handleSaveChallenge}
          disabled={isLoading || generatedQuestions.length === 0}
          className="bg-blue-dark hover:bg-blue-800 text-white font-bold py-3 px-6 rounded-lg"
        >
          {isLoading ? 'Salvando...' : 'Salvar Desafio'}
        </Button>
      )}
    </div>
  );
};

export default ChallengeForm;