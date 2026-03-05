import translations from '../i18n/translations';
import { useLanguage } from '../contexts/LanguageContext';

const useTranslation = () => {
  const { lang } = useLanguage();
  const t = (key) => {
    const entry = translations[lang] || {};
    return entry[key] || key;
  };
  return { t, lang };
};

export default useTranslation;
