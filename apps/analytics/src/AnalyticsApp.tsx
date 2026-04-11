import { Routes, Route } from 'react-router-dom';
import AnalyticsPage from './pages/AnalyticsPage';
import './styles/analytics.css';

export default function AnalyticsApp() {
  return (
    <div className="h-full bg-neutral-950 text-neutral-100">
      <Routes>
        <Route path="/*" element={<AnalyticsPage />} />
      </Routes>
    </div>
  );
}
