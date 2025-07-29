
import React from 'react';

const Footer: React.FC = () => {
  return (
    <footer className="bg-blue-dark text-white p-4 mt-8">
      <div className="container mx-auto text-center text-sm px-4"> {/* Adicionado px-4 */}
        <p>&copy; {new Date().getFullYear()} JS Competition Platform. All rights reserved.</p>
        <p className="text-gray-light mt-1">
          Desenvolvido para gamificar o aprendizado e identificar talentos.
        </p>
      </div>
    </footer>
  );
};

export default Footer;