import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Plus, Columns3, Users } from 'lucide-react';
import { useAuthStore } from '../../store/useAuthStore';
import { StatusBoardView, FamiliesDirectoryView, AddLeadModal } from '../family-leads';
import { Button } from '../../components/ui/Button';
import CampusBadge from '../../components/ui/CampusBadge';

export default function Leads() {
  const { campusId: urlCampusId } = useParams();
  const { user } = useAuthStore();
  const campusId = urlCampusId || sessionStorage.getItem('activeCampusId') || user?.campus_id || user?.campusId;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeView, setActiveView] = useState('board'); // 'board' | 'directory'

  return (
    <div className="space-y-4 font-sans h-[calc(100vh-76px)] lg:h-[calc(100vh-28px)] flex flex-col">
      <div className="w-full flex-1 min-h-0 flex flex-col">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 mb-2">
          <div>
            <CampusBadge />
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">Leads & Outreach</h1>
          </div>

          {/* Right Header Controls: View Switcher + Add Lead */}
          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/80">
              <button
                type="button"
                onClick={() => setActiveView('board')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeView === 'board'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Columns3 className="w-3.5 h-3.5" />
                <span>Status Board</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveView('directory')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  activeView === 'directory'
                    ? 'bg-white text-[#1865F2] shadow-2xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>All Families</span>
              </button>
            </div>

            <Button
              variant="accent"
              icon={Plus}
              onClick={() => setIsModalOpen(true)}
              className="h-10 px-4 text-xs font-bold rounded-xl shadow-xs shrink-0"
            >
              Add Lead
            </Button>
          </div>
        </div>

        {/* Active View */}
        <div className="mt-2">
          {activeView === 'board' ? (
            <StatusBoardView viewMode="board" />
          ) : (
            <FamiliesDirectoryView />
          )}
        </div>
      </div>

      <AddLeadModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          window.dispatchEvent(new CustomEvent('status-board:refresh'));
        }}
        initialCampusId={campusId}
      />
    </div>
  );
}
