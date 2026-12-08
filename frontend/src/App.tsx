import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import { AccueilPage } from './pages/AccueilPage';
import { ProposerIdee } from './pages/frontoffice/ProposerIdee';
import { LoginPage } from '@/pages/backoffice/LoginPage';
import { IdeesElevesPage } from '@/pages/backoffice/IdeesElevesPage';
import { IdeeDetailPublicationPage } from '@/pages/backoffice/IdeeDetailPublicationPage';
import { CalendrierPage } from '@/pages/backoffice/CalendrierPage';
import { AdminSessionProvider } from '@/lib/adminSession';
import { RequireAdmin } from '@/routes/RequireAdmin';
import { AppLayout } from "@/components/AppLayout";

export function App() {
  return (
    <BrowserRouter>
      <AdminSessionProvider>
          <Routes>
            <Route path="/" element={<AccueilPage />} />
            <Route path="/proposer" element={<ProposerIdee />} />
            <Route path="/login" element={<LoginPage />} />

          <Route element={<RequireAdmin />}>
          <Route element={ <AppLayout />}>
            <Route path="/admin" element={<Navigate to="/admin/idees" replace />} />
            <Route path="/admin/idees" element={<IdeesElevesPage />} />
            <Route path="/admin/idees/nouvelle" element={<IdeeDetailPublicationPage />} />
            <Route path="/admin/idees/:id" element={<IdeeDetailPublicationPage />} />
            <Route path="/calendrier" element={<CalendrierPage />} />
          </Route>
          </Route>
        </Routes>
      </AdminSessionProvider>
    </BrowserRouter>
  );
}

export default App;
