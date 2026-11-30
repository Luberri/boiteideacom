import { useState } from 'react';
import { BrowserRouter, Routes, Route } from "react-router"
import { Navbar, type NavSection } from './components/ui/navbar';
import { AccueilPage } from './pages/AccueilPage';
import { ProposerIdee } from './pages/frontoffice/ProposerIdee';
import { LoginPage } from '@/pages/backoffice/LoginPage';
import { IdeesElevesPage } from '@/pages/backoffice/IdeesElevesPage';
import { IdeeDetailPublicationPage } from '@/pages/backoffice/IdeeDetailPublicationPage';
import { CalendrierPage } from '@/pages/backoffice/CalendrierPage';
export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AccueilPage />} />
        <Route path="/proposer" element={<ProposerIdee />} />

        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin/idees" element={<IdeesElevesPage />} />
        <Route path="/admin/idees/:id" element={<IdeeDetailPublicationPage communityId="{1}"/>} />
        <Route path="/admin/idees/nouvelle" element={<IdeeDetailPublicationPage communityId={1} />} />
        <Route path="/calendrier" element={<CalendrierPage communityId={1} />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;