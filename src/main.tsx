import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// Rendered without StrictMode so React 18 double-effect mounting does not trigger
// @react-three/fiber v8's delayed 500ms forceContextLoss() cleanup on active WebGL canvases.
createRoot(document.getElementById('root')!).render(<App />);
