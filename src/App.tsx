import { AppLayout } from './components/layout/AppLayout';
import { SharePreview } from './components/share/SharePreview';

export default function App() {
  const shareMatch = window.location.pathname.match(/^\/share\/([^/]+)\/([^/]+)\/?$/);
  if (shareMatch) {
    const [, userId, noteId] = shareMatch;
    return <SharePreview userId={decodeURIComponent(userId)} noteId={decodeURIComponent(noteId)} />;
  }

  return <AppLayout />;
}
