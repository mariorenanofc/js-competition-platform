// components/tutor/ChallengeForm.tsx
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';

// --- INTERFACES NECESSÁRIAS ---
// Interface para as perguntas geradas pela IA
interface GeneratedQuestion {
  questionText: string;
  options: string[]; // Array de strings (ex: ["A) Opção 1", "B) Opção 2"])
  correctAnswer: string; // A letra da resposta correta (ex: "A", "B")
  points: number; // Pontos para a pergunta
}

// Interface para os dados do desafio no formulário (criação e edição)
interface ChallengeDataForForm {
  title: string;
  description: string;
  type: 'multiple_choice' | 'code_challenge';
  questions: GeneratedQuestion[];
  status: 'draft' | 'published' | 'archived';
  releaseDate?: string; // Como string para inputs de data HTML
  dueDate?: string;     // Como string para inputs de data HTML
  sourceFile?: File | null; // O arquivo a ser enviado (apenas para criação)
  sourceFileUrl?: string | null; // URL do arquivo original, se houver
}

// Props para o componente ChallengeForm
interface ChallengeFormProps {
  initialData?: Omit<ChallengeDataForForm, 'sourceFile'> & { id?: string } | null; // Dados para edição (sem sourceFile)
  challengeId?: string; // ID do desafio se estiver editando
}
// --- FIM DAS INTERFACES ---


const ChallengeForm: React.FC<ChallengeFormProps> = ({ initialData, challengeId }) => {
  const router = useRouter();
  const [formData, setFormData] = useState<ChallengeDataForForm>({
    title: '',
    description: '',
    type: 'multiple_choice',
    questions: [],
    status: 'draft',
    releaseDate: '',
    dueDate: '',
    sourceFile: null,
    sourceFileUrl: null, // Inicializa como null
  });
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [generatedQuestions, setGeneratedQuestions] = useState<GeneratedQuestion[]>([]);

  // Efeito para preencher o formulário se initialData for fornecido (modo edição)
  useEffect(() => {
    if (initialData) {
      setFormData({
        title: initialData.title || '',
        description: initialData.description || '',
        type: initialData.type || 'multiple_choice',
        questions: initialData.questions || [],
        status: initialData.status || 'draft',
        releaseDate: initialData.releaseDate || '',
        dueDate: initialData.dueDate || '',
        sourceFile: null, // Nunca preenche o input de arquivo em edição
        sourceFileUrl: initialData.sourceFileUrl || null,
      });
      setGeneratedQuestions(initialData.questions || []); // Carrega perguntas existentes para edição
      setMessage('Modo de Edição. Faça suas alterações e salve.'); // Mensagem para o tutor
    }
  }, [initialData]);

  // Handler para mudança de arquivo de upload
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFormData(prev => ({ ...prev, sourceFile: e.target.files![0] }));
      setMessage('');
      setGeneratedQuestions([]); // Limpa perguntas antigas ao selecionar novo arquivo
    }
  };

  // Handler para gerar perguntas com IA
  const handleGenerateQuestions = async () => {
    if (!formData.sourceFile) {
      setMessage('Por favor, selecione um arquivo para gerar as perguntas.');
      return;
    }

    setIsLoading(true);
    setMessage('Gerando perguntas por IA...');
    setGeneratedQuestions([]);

    const data = new FormData();
    data.append('file', formData.sourceFile);

    try {
      const response = await fetch('/api/ia/generate-questions', {
        method: 'POST',
        body: data,
      });

      const result = await response.json();

      if (response.ok) {
        setGeneratedQuestions(result.questions);
        setMessage('Perguntas geradas com sucesso! Revise e salve o desafio.');
        // Opcional: pré-preencher título/descrição com base no nome do arquivo
        if (!formData.title && formData.sourceFile?.name) {
            setFormData(prev => ({ ...prev, title: formData.sourceFile!.name.split('.')[0].replace(/[-_]/g, ' ') }));
        }
      } else {
        setMessage(`Erro ao gerar perguntas: ${result.message || 'Ocorreu um erro desconhecido.'}`);
        console.error('Erro detalhado da IA:', result.raw || result);
      }
    } catch (error) {
      setMessage('Erro de rede ou servidor ao tentar gerar perguntas.');
      console.error('Erro:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Handler para edição de perguntas geradas/existentes
  const handleQuestionChange = (index: number, field: keyof GeneratedQuestion, value: any) => {
    const updatedQuestions = [...generatedQuestions];
    // Garante que o objeto de pergunta existe, caso o array seja manipulado
    if (!updatedQuestions[index]) {
        updatedQuestions[index] = {} as GeneratedQuestion;
    }

    if (field === 'options' && typeof value === 'string') {
      updatedQuestions[index][field] = value.split(',').map(s => s.trim());
    } else if (field === 'points') { // Garante que pontos é um número
        updatedQuestions[index][field] = parseInt(value) || 0;
    } else {
      updatedQuestions[index][field] = value;
    }
    setGeneratedQuestions(updatedQuestions);
    // IMPORTANTE: Mantenha formData.questions sincronizado se você depender dele para validação final
    // setFormData(prev => ({ ...prev, questions: updatedQuestions })); // Descomentar se necessário para validações globais
  };

  // Handler para remover uma pergunta
  const handleRemoveQuestion = (index: number) => {
    setGeneratedQuestions(prev => prev.filter((_, i) => i !== index));
    // IMPORTANTE: Mantenha formData.questions sincronizado
    // setFormData(prev => ({ ...prev, questions: prev.questions.filter((_, i) => i !== index) })); // Descomentar se necessário para validações globais
  };

  // Handler para salvar/atualizar o desafio no Firestore
  const handleSaveChallenge = async () => {
    // Validação de campos obrigatórios
    if (!formData.title || formData.title.trim() === '') {
      setMessage('O Título do desafio é obrigatório.'); return;
    }
    if (!formData.description || formData.description.trim() === '') {
      setMessage('A Descrição do desafio é obrigatória.'); return;
    }
    if (generatedQuestions.length === 0) {
      setMessage('Pelo menos uma pergunta é obrigatória. Gere perguntas com IA ou adicione manualmente.'); return;
    }
    
    // Validação detalhada das perguntas
    const questionsValid = generatedQuestions.every(q => 
      q.questionText && q.questionText.trim() !== '' &&
      q.options && Array.isArray(q.options) && q.options.length === 4 && q.options.every(opt => typeof opt === 'string' && opt.trim() !== '') &&
      q.correctAnswer && typeof q.correctAnswer === 'string' && q.correctAnswer.trim().length === 1 &&
      q.points !== undefined && typeof q.points === 'number' && q.points >= 0 // Pontos podem ser 0
    );

    if (!questionsValid) {
        setMessage('Por favor, revise todas as perguntas: texto, 4 opções, resposta correta (letra) e pontos (>=0) são obrigatórios.');
        return;
    }

    setIsLoading(true);
    setMessage(initialData ? 'Atualizando desafio...' : 'Salvando desafio...');

    try {
      const method = initialData ? 'PUT' : 'POST'; // Usa PUT para edição, POST para criação
      const url = initialData ? `/api/challenges/${challengeId}` : '/api/challenges'; // URL da API
      
      const payload = {
        title: formData.title,
        description: formData.description,
        type: formData.type,
        questions: generatedQuestions, // Usa as perguntas geradas/editadas
        status: formData.status,       // Inclui o status
        // releaseDate e dueDate são tratados como strings YYYY-MM-DD para inputs de data
        releaseDate: formData.releaseDate ? new Date(formData.releaseDate) : undefined,
        dueDate: formData.dueDate ? new Date(formData.dueDate) : undefined,
        // sourceFileUrl: formData.sourceFileUrl // Inclua se quiser salvar/atualizar
      };

      const response = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (response.ok) {
        setMessage(`Desafio "${formData.title}" salvo com sucesso!`);
        // Limpa o formulário apenas se for uma CRIAÇÃO
        if (!initialData) {
          setFormData({ title: '', description: '', type: 'multiple_choice', questions: [], status: 'draft', releaseDate: '', dueDate: '', sourceFile: null, sourceFileUrl: null });
          setGeneratedQuestions([]);
        }
        router.push('/tutor/challenges'); // Redireciona para a lista de desafios após salvar/atualizar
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
      <h2 className="text-3xl font-bold text-blue-dark mb-6">{initialData ? 'Editar Desafio' : 'Criar Novo Desafio'}</h2>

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

        {/* Campos de Data e Status */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
                <label htmlFor="releaseDate" className="block text-gray-700 text-sm font-bold mb-2">
                    Data de Publicação:
                </label>
                <Input
                    id="releaseDate"
                    type="date"
                    value={formData.releaseDate || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, releaseDate: e.target.value }))}
                />
            </div>
            <div>
                <label htmlFor="dueDate" className="block text-gray-700 text-sm font-bold mb-2">
                    Data Limite:
                </label>
                <Input
                    id="dueDate"
                    type="date"
                    value={formData.dueDate || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, dueDate: e.target.value }))}
                />
            </div>
            <div>
                <label htmlFor="status" className="block text-gray-700 text-sm font-bold mb-2">
                    Status:
                </label>
                <select
                    id="status"
                    value={formData.status}
                    onChange={(e) => setFormData(prev => ({ ...prev, status: e.target.value as 'draft' | 'published' | 'archived' }))}
                    className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                >
                    <option value="draft">Rascunho</option>
                    <option value="published">Publicado</option>
                    <option value="archived">Arquivado</option>
                </select>
            </div>
        </div>

        {/* Upload de Arquivo para Geração de Perguntas (apenas no modo criação) */}
        {!initialData && (
            <div>
            <label htmlFor="sourceFile" className="block text-gray-700 text-sm font-bold mb-2">
                Upload do Arquivo da Aula (PDF, DOCX, TXT):
            </label>
            <Input
                id="sourceFile"
                type="file"
                onChange={handleFileChange}
                accept=".pdf,.docx,.txt"
            />
            <p className="text-sm text-gray-500 mt-1">
                Envie o conteúdo da aula para a IA gerar perguntas.
            </p>
            </div>
        )}

        {/* Botão para Gerar Perguntas (apenas no modo criação) */}
        {!initialData && (
            <Button
            onClick={handleGenerateQuestions}
            disabled={!formData.sourceFile || isLoading}
            className="bg-orange-primary hover:bg-orange-600 text-white font-bold py-2 px-4 rounded-lg"
            >
            {isLoading ? 'Gerando...' : 'Gerar Perguntas com IA'}
            </Button>
        )}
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