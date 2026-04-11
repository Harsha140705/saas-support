import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from '@support/store';
import CustomerPortalApp from './CustomerPortalApp';
import './index.css';

const root = document.getElementById('customer-portal-root');
if (!root) throw new Error('No #customer-portal-root element');

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <CustomerPortalApp />
      </BrowserRouter>
    </Provider>
  </React.StrictMode>,
);
