import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { LanguageProvider } from '../contexts/LanguageContext';
import Header from '../components/Header';
import FarmerDashboard from '../pages/farmer/Dashboard';
import { MemoryRouter } from 'react-router-dom';

// simple helper component using translation
import useTranslation from '../hooks/useTranslation';
const Sample = () => {
  const { t, lang } = useTranslation();
  return <div data-testid="sample">{t('welcome')} ({lang})</div>;
};

describe('language switching', () => {
  it('should toggle between Tamil and English', () => {
    render(
      <MemoryRouter>
        <LanguageProvider>
          <Header />
          <Sample />
        </LanguageProvider>
      </MemoryRouter>
    );

    // initial language default ta
    expect(screen.getByTestId('sample').textContent).toMatch(/வரவேற்பு, \(ta\)/);

    // click English button in selector (the first one we find)
    const engBtns = screen.getAllByRole('button', { name: /English/i });
    expect(engBtns.length).toBeGreaterThan(0);
    fireEvent.click(engBtns[0]);
    expect(screen.getByTestId('sample').textContent).toMatch(/Welcome, \(en\)/);

    // click Tamil
    const taBtns = screen.getAllByRole('button', { name: /தமிழ்/i });
    expect(taBtns.length).toBeGreaterThan(0);
    fireEvent.click(taBtns[0]);
    expect(screen.getByTestId('sample').textContent).toMatch(/வரவேற்பு, \(ta\)/);
  });
});
