import { BrowserRouter } from 'react-router-dom';
import { AppRouter } from './router/AppRouter';
import { ToastProvider } from '@support/ui';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AppRouter />
      </ToastProvider>
    </BrowserRouter>
  );
}
