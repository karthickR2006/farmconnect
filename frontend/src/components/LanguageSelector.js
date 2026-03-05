import React from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { FaGlobe } from 'react-icons/fa';

const LanguageSelector = () => {
  const { lang, setLang } = useLanguage();

  return (
    <div className="flex items-center space-x-2">
      <FaGlobe className="text-xl text-white" />
      <button
        onClick={() => setLang('ta')}
        className={`px-3 py-1 rounded-full text-sm font-semibold transition ${
          lang === 'ta'
            ? 'bg-red-600 text-white shadow'
            : 'bg-white/20 text-white border border-white/40 hover:bg-white/30'
        }`}
      >
        தமிழ்
      </button>
      <button
        onClick={() => setLang('en')}
        className={`px-3 py-1 rounded-full text-sm font-semibold transition ${
          lang === 'en'
            ? 'bg-red-600 text-white shadow'
            : 'bg-white/20 text-white border border-white/40 hover:bg-white/30'
        }`}
      >
        English
      </button>
    </div>
  );
};

export default LanguageSelector;
