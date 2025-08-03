// components/common/ConfirmationDialog.tsx
import React from 'react';
import Button from '@/components/ui/Button'; // Reutilizamos nosso componente Button

interface ConfirmationDialogProps {
  isOpen: boolean; // Controla a visibilidade do diálogo
  title: string;
  message: string;
  onConfirm: () => void; // Função a ser chamada ao confirmar
  onCancel: () => void;  // Função a ser chamada ao cancelar
  confirmText?: string;  // Texto do botão de confirmação (padrão: "Confirmar")
  cancelText?: string;   // Texto do botão de cancelar (padrão: "Cancelar")
  confirmButtonClass?: string; // Classes Tailwind adicionais para o botão de confirmação
  cancelButtonClass?: string;  // Classes Tailwind adicionais para o botão de cancelar
}

const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  isOpen,
  title,
  message,
  onConfirm,
  onCancel,
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  confirmButtonClass = 'bg-red-500 hover:bg-red-600', // Padrão para exclusão
  cancelButtonClass = 'bg-gray-300 hover:bg-gray-400 text-gray-800',
}) => {
  if (!isOpen) return null; // Não renderiza nada se não estiver aberto

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 max-w-sm w-full transform scale-100 opacity-100 transition-all duration-300 ease-out">
        <h3 className="text-xl font-bold text-blue-dark mb-4">{title}</h3>
        <p className="text-gray-700 mb-6">{message}</p>
        <div className="flex justify-end space-x-3">
          <Button
            onClick={onCancel}
            className={cancelButtonClass}
          >
            {cancelText}
          </Button>
          <Button
            onClick={onConfirm}
            className={confirmButtonClass}
          >
            {confirmText}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationDialog;