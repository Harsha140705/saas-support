import { Routes, Route, Navigate } from 'react-router-dom';
import { CustomerTicketsPage } from './pages/CustomerTicketsPage';
import { CustomerTicketDetailPage } from './pages/CustomerTicketDetailPage';

export default function CustomerPortalApp() {
  return (
    <div className="h-full w-full bg-neutral-950 flex flex-col">
      <Routes>
        <Route path="/" element={<Navigate to="tickets" replace />} />
        <Route path="tickets" element={<CustomerTicketsPage />} />
        <Route path="tickets/:id" element={<CustomerTicketDetailPage />} />
      </Routes>
    </div>
  );
}
