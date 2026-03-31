import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useListUsersQuery, useInviteUserMutation, useUpdateUserMutation, useDeleteUserMutation } from '../api/adminApi';
import type { User } from '../api/adminApi';
import { Modal, ConfirmModal, Field, Btn } from '../components/shared';
import { clsx } from 'clsx';
import { Search, ChevronDown, Trash2, MoreVertical, Copy, Settings, Bell, Phone, MessageSquare, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

const ROLES  = ['CUSTOMER', 'AGENT', 'SUPERVISOR', 'ADMIN'];
const STATUS = ['active', 'inactive', 'suspended'];

const inviteSchema = z.object({
  name:  z.string().min(2, 'Name required'),
  email: z.string().email('Valid email required'),
  role:  z.enum(['CUSTOMER', 'AGENT', 'SUPERVISOR', 'ADMIN']),
});
type InviteForm = z.infer<typeof inviteSchema>;

const TopTabs = ['Business Profile', 'My Staff', 'Notifications', 'Channels', 'Billing'];
const SubTabs = ['Staffs', 'Invited Users', 'Roles'];

export default function UsersPage() {
  const [search, setSearch]         = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [showInvite, setShowInvite] = useState(false);
  const [editing, setEditing]       = useState<User | null>(null);
  const [deleting, setDeleting]     = useState<User | null>(null);
  const [activeTab, setActiveTab]   = useState('My Staff');
  const [activeSubTab, setActiveSubTab] = useState('Staffs');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // pagination
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const { data, isLoading } = useListUsersQuery({ search: search || undefined, role: roleFilter ? roleFilter.toLowerCase() : undefined });
  const users = data?.data ?? [];

  const [inviteUser, { isLoading: inviting }] = useInviteUserMutation();
  const [updateUser, { isLoading: updating }] = useUpdateUserMutation();
  const [deleteUser]                          = useDeleteUserMutation();

  const { register, handleSubmit, reset, formState: { errors } } = useForm<InviteForm>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { role: 'AGENT' },
  });

  const onInvite = handleSubmit(async (data) => {
    // lowercase roles for backend compatibility if necessary
    const submission = { ...data, role: data.role.toLowerCase() as any };
    await inviteUser(submission).unwrap();
    reset(); setShowInvite(false);
  });

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const toggleAll = () => {
    if (selectedIds.size === users.length && users.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(users.map(u => u.id)));
    }
  };

  const formatRoleText = (roleValue: string) => {
    return roleValue.toUpperCase();
  };

  return (
    <div className="flex flex-col h-full bg-neutral-950 font-sans text-neutral-200">
      
      {/* Simulation of App Header based on the image provided */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-neutral-800/80 bg-neutral-900/50 flex-shrink-0">
        <div className="flex items-center gap-2 cursor-pointer hover:bg-neutral-800/40 px-3 py-1.5 rounded transition">
          <span className="text-sm font-medium text-neutral-300">Quantixone Solutions...</span>
          <ChevronDown className="w-4 h-4 text-neutral-500" />
        </div>
        <div className="flex items-center gap-4">
          <div className="w-8 h-8 rounded-full bg-neutral-800 flex items-center justify-center hover:bg-neutral-700 cursor-pointer transition">
            <Bell className="w-4 h-4 text-neutral-400" />
          </div>
          <div className="w-8 h-8 rounded-full bg-orange-500/10 text-orange-500 flex items-center justify-center hover:bg-orange-500/20 cursor-pointer transition">
            <Phone className="w-4 h-4" />
          </div>
          <div className="w-8 h-8 rounded-full bg-neutral-600/30 flex items-center justify-center hover:bg-neutral-600/50 cursor-pointer transition border border-neutral-600/50">
            <MessageSquare className="w-4 h-4 text-neutral-300" />
          </div>
          <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center text-xs font-bold text-white shadow-md shadow-indigo-500/20 cursor-pointer">
            SS
          </div>
        </div>
      </div>

      {/* Top Tabs */}
      <div className="px-6 flex items-end gap-6 border-b border-neutral-800/80 bg-neutral-900/30 flex-shrink-0 pt-2 shadow-sm">
        {TopTabs.map(tab => (
          <button 
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={clsx(
              "pb-3 text-sm font-medium transition-all relative outline-none flex items-center gap-2",
              activeTab === tab ? "text-primary-400" : "text-neutral-500 hover:text-neutral-300"
            )}
          >
            {tab === "Business Profile" && <Settings className="w-4 h-4 mb-0.5" />}
            {tab === "My Staff" && <svg className="w-4 h-4 mb-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>}
            {tab === "Notifications" && <Bell className="w-4 h-4 mb-0.5" />}
            {tab === "Channels" && <svg className="w-4 h-4 mb-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>}
            {tab === "Billing" && <span className="font-serif italic font-bold text-lg mb-0.5" style={{ lineHeight: '1rem' }}>₹</span>}
            {tab}
            {activeTab === tab && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-500 rounded-t-full shadow-[0_0_8px_rgba(99,102,241,0.6)]" />
            )}
          </button>
        ))}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-hidden flex flex-col p-6 bg-neutral-950/40">
        
        {/* Actions bar */}
        <div className="flex items-center justify-between mb-6 flex-shrink-0">
          <div className="flex items-center gap-3">
            <button className="px-4 py-2 border border-neutral-800 rounded text-sm font-medium text-neutral-400 hover:text-neutral-200 hover:border-neutral-600 transition flex items-center gap-2">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
              Change Role
            </button>
            <button className="px-4 py-2 border border-neutral-800 rounded text-sm font-medium text-neutral-400 hover:text-neutral-200 hover:border-neutral-600 transition flex items-center gap-2">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              Deactivate
            </button>
            <button className="px-5 py-2 border border-red-500/20 bg-red-500/10 text-red-500 rounded text-sm font-medium hover:bg-red-500/20 transition flex items-center gap-2 shadow-sm">
              <Trash2 className="w-4 h-4" />
              Remove
            </button>
          </div>
          
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                <svg className="w-4 h-4 text-neutral-500" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
              </div>
              <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}
                className="pl-9 pr-8 py-2 border border-neutral-800 bg-neutral-900 rounded text-sm text-neutral-300 outline-none focus:border-primary-500 appearance-none min-w-[140px]">
                <option value="">All Roles</option>
                {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
              <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none">
                <ChevronDown className="w-4 h-4 text-neutral-500" />
              </div>
            </div>
            
            <div className="relative">
              <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none">
                <Search className="w-4 h-4 text-neutral-500" />
              </div>
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..."
                className="pl-9 pr-4 py-2 border border-neutral-800 bg-neutral-900 rounded text-sm text-neutral-200 outline-none focus:border-primary-500 min-w-[220px] transition-colors" />
            </div>

            <button onClick={() => setShowInvite(true)} className="px-5 py-2 bg-primary-600 hover:bg-primary-500 text-white rounded text-sm font-medium transition shadow-[0_0_15px_rgba(99,102,241,0.3)] flex items-center gap-2">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" /></svg>
              Invite new
            </button>
          </div>
        </div>

        {/* Data Container */}
        <div className="flex-1 border border-neutral-800 bg-neutral-900/40 rounded-lg overflow-hidden flex flex-col shadow-xl">
          {/* Sub Navigation */}
          <div className="flex items-center gap-6 px-1 border-b border-neutral-800 bg-neutral-900/60 pt-1">
            {SubTabs.map(tab => (
              <button 
                key={tab}
                onClick={() => setActiveSubTab(tab)}
                className={clsx(
                  "px-4 py-3 text-sm font-medium transition-all relative flex items-center gap-2",
                  activeSubTab === tab ? "text-primary-400 bg-neutral-800/20" : "text-neutral-500 hover:text-neutral-300"
                )}
              >
                {tab === "Staffs" && <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>}
                {tab === "Invited Users" && <svg className="w-4 h-4 text-neutral-400" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>}
                {tab === "Roles" && <svg className="w-4 h-4 text-neutral-400" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>}
                {tab}
                {activeSubTab === tab && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary-500 rounded-t-full shadow-[0_0_8px_rgba(99,102,241,0.6)]" />
                )}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-800 text-xs font-semibold text-primary-400 sticky top-0 bg-neutral-900/95 backdrop-blur-sm z-10">
                  <th className="px-5 py-4 w-12 text-center">
                    <input type="checkbox" onChange={toggleAll} checked={selectedIds.size === users.length && users.length > 0} 
                      className="w-4 h-4 rounded border-neutral-700 bg-neutral-900 text-primary-500 focus:ring-primary-500/30 accent-primary-500 translate-y-0.5" />
                  </th>
                  <th className="py-4 px-2 w-12 text-center">#</th>
                  <th className="py-4 px-4 font-semibold tracking-wide uppercase text-[11px]">Full Name</th>
                  <th className="py-4 px-4 font-semibold tracking-wide uppercase text-[11px]">Email</th>
                  <th className="py-4 px-4 font-semibold tracking-wide uppercase text-[11px]">Phone</th>
                  <th className="py-4 px-4 font-semibold tracking-wide uppercase text-[11px]">Company</th>
                  <th className="py-4 px-4 font-semibold tracking-wide uppercase text-[11px]">Role</th>
                  <th className="py-4 px-4 text-center">
                    <div className="flex justify-center text-primary-400">
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 12h14M12 5l7 7-7 7" /></svg>
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-neutral-500 animate-pulse">Loading directory...</td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-10 text-center text-neutral-500">
                      <div className="flex flex-col items-center justify-center">
                         <div className="w-16 h-16 rounded-full bg-neutral-800/50 flex items-center justify-center mb-4 border border-neutral-700">
                           <svg className="w-8 h-8 text-neutral-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4.5v15m7.5-7.5h-15" /></svg>
                         </div>
                         <h3 className="text-neutral-200 font-medium text-lg mb-1">No personnel found</h3>
                         <p className="text-neutral-500 text-sm">Use the "Invite new" button to augment your roster.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  users.map((u, i) => {
                    const idx = (page - 1) * pageSize + i + 1;
                    const isSelected = selectedIds.has(u.id);
                    // Mock Badge mapping
                    const isOwner = u.role === 'admin' && i === 0;
                    
                    return (
                      <tr key={u.id} className={clsx(
                        "border-b border-neutral-800/60 hover:bg-neutral-800/20 transition-colors group",
                        isSelected && "bg-primary-500/5 hover:bg-primary-500/10"
                      )}>
                        <td className="px-5 py-4 text-center">
                          <input type="checkbox" checked={isSelected} onChange={() => toggleSelect(u.id)}
                            className="w-4 h-4 rounded border-neutral-700 bg-neutral-900 text-primary-500 focus:ring-primary-500/30 accent-primary-500 translate-y-0.5" />
                        </td>
                        <td className="py-4 px-2 text-center text-sm text-neutral-500">{idx}</td>
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3">
                            {u.avatar_url ? (
                              <img src={u.avatar_url} className="w-8 h-8 rounded-full border border-neutral-700" alt="" />
                            ) : (
                              <div className={clsx(
                                "w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shadow-sm",
                                i % 3 === 0 ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" :
                                i % 3 === 1 ? "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20" :
                                "bg-sky-500/10 text-sky-400 border border-sky-500/20"
                              )}>
                                {u.name.substring(0,2).toUpperCase()}
                              </div>
                            )}
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium text-neutral-200">{u.name}</span>
                              {isOwner && (
                                <span className="px-2 py-0.5 text-[10px] uppercase tracking-wider font-semibold rounded-full border border-green-500/30 text-green-400 bg-green-500/10">
                                  Owner
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-2 text-sm text-primary-400 hover:text-primary-300">
                            <svg className="w-4 h-4 text-neutral-500" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                            {u.email}
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-2 text-sm text-primary-400 hover:text-primary-300">
                            <svg className="w-4 h-4 text-neutral-500" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                            {u.phone || '+91 - '}
                          </div>
                        </td>
                        <td className="py-4 px-4 text-sm text-neutral-300">
                           {i % 2 === 0 ? 'PR Technologies' : 'GrooveInnovations'}
                        </td>
                        <td className="py-4 px-4">
                          <span className={clsx(
                            "px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider rounded border",
                            u.role === 'admin' ? "bg-fuchsia-500/10 text-fuchsia-400 border-fuchsia-500/20" :
                            "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                          )}>
                            {formatRoleText(u.role)}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-center">
                          <div className="flex justify-center">
                             <button onClick={() => setEditing(u)} className="p-1.5 rounded text-neutral-500 hover:bg-neutral-800 hover:text-neutral-300 transition">
                                <MoreVertical className="w-4 h-4" />
                             </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex items-center justify-between px-6 py-4 border-t border-neutral-800 bg-neutral-900/60 flex-shrink-0">
             <div className="text-sm font-medium text-primary-400">
               Showing 1-{users.length} of {users.length} results
             </div>
             
             <div className="flex items-center gap-6">
                <div className="flex items-center gap-2 text-sm text-neutral-400">
                  <span>Go to</span>
                  <input type="text" value={page} readOnly className="w-10 text-center py-1 bg-neutral-950 border border-neutral-800 rounded outline-none" />
                </div>
                
                <div className="flex items-center gap-2 text-sm text-neutral-400">
                  <span>Rows per page</span>
                  <select className="bg-neutral-950 border border-neutral-800 rounded py-1 pl-2 pr-6 outline-none appearance-none">
                    <option>10</option>
                    <option>25</option>
                  </select>
                </div>
                
                <div className="flex items-center gap-1">
                   <button className="p-1.5 rounded border border-neutral-800 text-neutral-500 hover:bg-neutral-800 hover:text-neutral-300 disabled:opacity-50"><ChevronsLeft className="w-4 h-4" /></button>
                   <button className="p-1.5 rounded border border-neutral-800 text-neutral-500 hover:bg-neutral-800 hover:text-neutral-300 disabled:opacity-50"><ChevronLeft className="w-4 h-4" /></button>
                   <button className="px-3 py-1 rounded border border-primary-500/50 bg-primary-500/10 text-primary-400 font-medium text-sm">1</button>
                   <button disabled className="p-1.5 rounded border border-neutral-800 text-neutral-500 hover:bg-neutral-800 hover:text-neutral-300 disabled:opacity-50"><ChevronRight className="w-4 h-4" /></button>
                   <button disabled className="p-1.5 rounded border border-neutral-800 text-neutral-500 hover:bg-neutral-800 hover:text-neutral-300 disabled:opacity-50"><ChevronsRight className="w-4 h-4" /></button>
                </div>
             </div>
          </div>
        </div>
      </div>

      {/* Invite modal */}
      {showInvite && (
        <Modal title="Invite User" onClose={() => { setShowInvite(false); reset(); }}>
          <form onSubmit={onInvite} className="space-y-4">
            <Field label="Full Name" error={errors.name?.message}>
              <input {...register('name')} className={clsx('field bg-neutral-900 border-neutral-800 focus:border-primary-500', errors.name && 'border-red-500/50')} placeholder="Jane Smith" />
            </Field>
            <Field label="Email" error={errors.email?.message}>
              <input {...register('email')} type="email" className={clsx('field bg-neutral-900 border-neutral-800 focus:border-primary-500', errors.email && 'border-red-500/50')} placeholder="jane@company.com" />
            </Field>
            <Field label="Role" error={errors.role?.message}>
              <select {...register('role')} className="field bg-neutral-900 border-neutral-800 focus:border-primary-500">
                {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </Field>
            <div className="flex justify-end gap-2 pt-4">
              <Btn variant="secondary" onClick={() => { setShowInvite(false); reset(); }}>Cancel</Btn>
              <Btn type="submit" disabled={inviting} className="bg-primary-600 hover:bg-primary-500 shadow-md shadow-primary-500/20 text-white border-0">
                {inviting ? 'Sending…' : 'Send Invite'}
              </Btn>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit modal */}
      {editing && (
        <Modal title={`Edit — ${editing.name}`} onClose={() => setEditing(null)}>
          <div className="space-y-4">
            <Field label="Role">
              <select defaultValue={editing.role.toUpperCase()}
                onChange={(e) => updateUser({ id: editing.id, role: e.target.value.toLowerCase() as any })}
                className="field bg-neutral-900 border-neutral-800 focus:border-primary-500">
                {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </Field>
            <Field label="Status">
              <select defaultValue={editing.status}
                onChange={(e) => updateUser({ id: editing.id, status: e.target.value as any })}
                className="field bg-neutral-900 border-neutral-800 focus:border-primary-500">
                {STATUS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <div className="flex justify-between items-center pt-4">
              <button 
                onClick={() => { setDeleting(editing); setEditing(null); }} 
                className="text-red-400 hover:text-red-300 text-sm font-medium transition flex items-center gap-1"
              >
                <Trash2 className="w-4 h-4" /> Delete Access
              </button>
              <Btn onClick={() => setEditing(null)} disabled={updating} className="bg-primary-600 hover:bg-primary-500 shadow-md shadow-primary-500/20 text-white border-0">
                {updating ? 'Saving…' : 'Done'}
              </Btn>
            </div>
          </div>
        </Modal>
      )}

      {/* Delete confirm */}
      {deleting && (
        <ConfirmModal
          title="Delete User"
          message={`Remove ${deleting.name} permanently? This action cannot be undone.`}
          onConfirm={async () => { await deleteUser(deleting.id); setDeleting(null); }}
          onCancel={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
