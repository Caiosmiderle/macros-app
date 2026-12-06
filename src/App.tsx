import { Route, Routes } from 'react-router-dom';
import { Shell } from './components/Shell';
import { UpdatePrompt } from './components/UpdatePrompt';
import { NativeBridge } from './native/NativeBridge';
import { Today } from './pages/Today';
import { ProgressPage } from './features/progress/ProgressPage';
import { ChatPage } from './features/chat/ChatPage';
import { ImportReview } from './features/plan/ImportReview';
import { PlanPage } from './features/plan/PlanPage';
import { MarmitasPage } from './features/prep/MarmitasPage';
import { Profile } from './pages/Profile';
import { Settings } from './pages/Settings';

export function App() {
  return (
    <>
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<Today />} />
          <Route path="plano" element={<PlanPage />} />
          <Route path="plano/revisar" element={<ImportReview />} />
          <Route path="marmitas" element={<MarmitasPage />} />
          <Route path="chat" element={<ChatPage />} />
          <Route path="progresso" element={<ProgressPage />} />
          <Route path="perfil" element={<Profile />} />
          <Route path="config" element={<Settings />} />
          <Route path="*" element={<Today />} />
        </Route>
      </Routes>
      <UpdatePrompt />
      <NativeBridge />
    </>
  );
}
