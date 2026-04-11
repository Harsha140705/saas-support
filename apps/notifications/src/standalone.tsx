import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from '@support/store';
import NotificationsApp from './NotificationsApp';
import './styles/notifications.css';

const root = document.getElementById('notif-root');
if (!root) throw new Error('No #notif-root element');
ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <NotificationsApp />
      </BrowserRouter>
    </Provider>
  </React.StrictMode>,
);
