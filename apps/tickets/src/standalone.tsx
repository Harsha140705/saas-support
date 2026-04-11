/**
 * Standalone entry — used for `pnpm dev` in the tickets MFE directly (without shell).
 * Wraps TicketsApp with the minimum required providers.
 */
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from '@support/store';
import TicketsApp from './TicketsApp';
import './styles/tickets.css';

const root = document.getElementById('tickets-root');
if (!root) throw new Error('No #tickets-root element');

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <TicketsApp />
      </BrowserRouter>
    </Provider>
  </React.StrictMode>,
);
