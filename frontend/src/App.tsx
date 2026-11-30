import { useState } from 'react';
import { BrowserRouter, Routes, Route } from "react-router"
import { Navbar, type NavSection } from './components/ui/navbar';
import { AccueilPage } from './pages/AccueilPage';
export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AccueilPage />} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;