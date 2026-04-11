import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from '@support/store';
import AdminApp from './AdminApp';
import './styles/admin.css';

const root = document.getElementById('admin-root');
if (!root) throw new Error('No #admin-root element');
ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <AdminApp />
      </BrowserRouter>
    </Provider>
  </React.StrictMode>,
);
