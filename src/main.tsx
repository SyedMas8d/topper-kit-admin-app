import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import './styles.css';
import { session } from './api';
import { Layout } from './components/Layout';
import { ChildCreditsPage } from './pages/ChildCreditsPage';
import { CreditsPage } from './pages/CreditsPage';
import { DocumentPage } from './pages/DocumentPage';
import { EnrolmentPage } from './pages/EnrolmentPage';
import { Documents } from './pages/Documents';
import { Login } from './pages/Login';
import { PageReview } from './pages/PageReview';
import { PrintedQuestions } from './pages/PrintedQuestions';
import { ParentsPage } from './pages/ParentsPage';
import { Upload } from './pages/Upload';
import { UsagePage } from './pages/UsagePage';

// Every page but the login needs the admin key of this tab's session.
function Guarded({ children }: { children: React.ReactNode }) {
  return session.key() ? <Layout>{children}</Layout> : <Navigate to="/login" replace />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Guarded><Documents /></Guarded>} />
        <Route path="/upload" element={<Guarded><Upload /></Guarded>} />
        <Route path="/documents/:id" element={<Guarded><DocumentPage /></Guarded>} />
        <Route path="/documents/:id/pages" element={<Guarded><PageReview /></Guarded>} />
        <Route path="/documents/:id/pages/:page" element={<Guarded><PageReview /></Guarded>} />
        <Route path="/documents/:id/printed" element={<Guarded><PrintedQuestions /></Guarded>} />
        <Route path="/usage" element={<Guarded><UsagePage /></Guarded>} />
        <Route path="/boards" element={<Guarded><EnrolmentPage /></Guarded>} />
        <Route path="/parents" element={<Guarded><ParentsPage /></Guarded>} />
        <Route path="/credits" element={<Guarded><CreditsPage /></Guarded>} />
        <Route path="/credits/children/:id" element={<Guarded><ChildCreditsPage /></Guarded>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
