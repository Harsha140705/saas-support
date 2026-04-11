/**
 * TicketsApp — federated root component exposed as tickets/TicketsApp.
 * The shell mounts this inside its <AppLayout> so no extra layout needed.
 * Provides its own sub-router with React Router <Routes> (relative to /tickets).
 */
import { Routes, Route } from 'react-router-dom';
import TicketListPage from './pages/TicketListPage';
import TicketDetailPage from './pages/TicketDetailPage';
import TicketCreatePage from './pages/TicketCreatePage';
import TicketEditPage from './pages/TicketEditPage';
import KanbanPage from './pages/KanbanPage';

export default function TicketsApp() {
  return (
    <div className="h-full flex flex-col bg-neutral-950 text-neutral-100">
      <Routes>
        <Route index              element={<TicketListPage />} />
        <Route path="new"         element={<TicketCreatePage />} />
        <Route path="kanban"      element={<KanbanPage />} />
        <Route path=":id"         element={<TicketDetailPage />} />
        <Route path=":id/edit"    element={<TicketEditPage />} />
      </Routes>
    </div>
  );
}
