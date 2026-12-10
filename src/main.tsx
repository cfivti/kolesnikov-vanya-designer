import { createRoot, hydrateRoot } from 'react-dom/client';
import Home from './page';
import './globals.css';

const container = document.getElementById('root');
if (!container) throw new Error('Missing portfolio root');

if (container.querySelector('main')) {
  hydrateRoot(container, <Home />);
} else {
  createRoot(container).render(<Home />);
}
