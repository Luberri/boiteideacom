import { useState } from 'react';
import { BrowserRouter, Routes, Route } from "react-router"
import { Navbar, type NavSection } from './components/ui/navbar';
import { AccueilPage } from './pages/AccueilPage';
import { ProposerIdee } from './pages/frontoffice/ProposerIdee';
import { LoginPage } from '@/pages/backoffice/LoginPage';
import { IdeesElevesPage } from '@/pages/backoffice/IdeesElevesPage';
export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AccueilPage />} />
        <Route path="/proposer" element={<ProposerIdee />} />

        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin/idees" element={<IdeesElevesPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;