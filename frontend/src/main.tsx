import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { applyThemeToDocument, loadSavedTheme } from './utils/themes';
import './index.css';

// Apply saved theme (or default Rapido Yellow) immediately before first paint
applyThemeToDocument(loadSavedTheme());

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
