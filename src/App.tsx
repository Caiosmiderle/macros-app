import { Route, Routes } from 'react-router-dom';
import { Shell } from './components/Shell';
import { UpdatePrompt } from './components/UpdatePrompt';
import { Today } from './pages/Today';
import { Chat, Plan, Progress } from './pages/Placeholders';
import { Profile } from './pages/Profile';
import { Settings } from './pages/Settings';

export function App() {
  return (
    <>
      <Routes>
        <Route element={<Shell />}>
          <Route index element={<Today />} />
          <Route path="plano" element={<Plan />} />
          <Route path="chat" element={<Chat />} />
          <Route path="progresso" element={<Progress />} />
          <Route path="perfil" element={<Profile />} />
          <Route path="config" element={<Settings />} />
          <Route path="*" element={<Today />} />
        </Route>
      </Routes>
      <UpdatePrompt />
    </>
  );
}
