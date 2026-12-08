import { Route, Routes } from 'react-router';
import { Layout } from './components/Layout.jsx';
import Home from './pages/Home.jsx';
import Hubs from './pages/Hubs.jsx';
import NotFound from './pages/NotFound.jsx';
import Send from './pages/Send.jsx';
import Track from './pages/Track.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="track" element={<Track />} />
        <Route path="track/:code" element={<Track />} />
        <Route path="send" element={<Send />} />
        <Route path="hubs" element={<Hubs />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
