import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from '@support/store';
import DashboardApp from './DashboardApp';
import './styles/dashboard.css';

const root = document.getElementById('dashboard-root');
if (!root) throw new Error('No #dashboard-root element');
ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <DashboardApp />
      </BrowserRouter>
    </Provider>
  </React.StrictMode>,
);
