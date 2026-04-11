import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from '@support/store';
import AnalyticsApp from './AnalyticsApp';
import './styles/analytics.css';

const root = document.getElementById('analytics-root');
if (!root) throw new Error('No #analytics-root element');
ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <AnalyticsApp />
      </BrowserRouter>
    </Provider>
  </React.StrictMode>,
);
