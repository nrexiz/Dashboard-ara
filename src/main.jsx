import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@zakisheriff/liquid-glass/styles.css';
import './styles/tokens.css';
import './styles/app.css';
import { I18nProvider } from './i18n/index.jsx';
import { SessionProvider } from './api/session.jsx';
import { ToastProvider } from './components/Feedback.jsx';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <I18nProvider>
        <SessionProvider>
          <ToastProvider>
            <App />
          </ToastProvider>
        </SessionProvider>
      </I18nProvider>
    </BrowserRouter>
  </StrictMode>,
);
