import React from 'react';
import type { IRiskRecordResponse } from '@shared/types';

interface RiskCardProps {
  risk: IRiskRecordResponse;
  onEdit: () => void;
  onDelete: () => void;
}

export const RiskCard: React.FC<RiskCardProps> = ({ risk, onEdit, onDelete }) => {
  const totalAssets = risk.assets.length;
  const totalThreats = risk.assets.reduce(
    (sum, a) => sum + a.threats.length,
    0
  );

  const hasHighRisk = risk.assets.some((a) =>
    a.threats.some((t) => t.analysis.riskLevel === 'High')
  );

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow group relative overflow-hidden">
      <div
        className={`absolute top-0 right-0 w-24 h-24 ${
          hasHighRisk ? 'bg-red-50' : 'bg-blue-50'
        } rounded-bl-full -mr-8 -mt-8 opacity-50 group-hover:scale-110 transition-transform`}
      />

      <div className="flex justify-between mb-4 relative z-10">
        <span className="text-xs font-bold text-blue-600 uppercase tracking-widest">
          {risk.riskId || 'UNNAMED'}
        </span>
        <span className="text-xs text-slate-400">
          {new Date(risk.updatedAt).toLocaleDateString()}
        </span>
      </div>

      <h3 className="text-xl font-bold text-slate-800 mb-2 truncate relative z-10">
        {risk.owner || 'No Owner Assigned'}
      </h3>

      <div className="flex gap-4 mb-6 relative z-10">
        <div className="flex flex-col">
          <span className="text-[10px] font-bold text-slate-400 uppercase">
            Assets
          </span>
          <span className="font-semibold">{totalAssets}</span>
        </div>
        <div className="flex flex-col">
          <span className="text-[10px] font-bold text-slate-400 uppercase">
            Threats
          </span>
          <span className="font-semibold">{totalThreats}</span>
        </div>
        {hasHighRisk && (
          <div className="flex flex-col">
            <span className="text-[10px] font-bold text-red-400 uppercase">
              Status
            </span>
            <span className="font-semibold text-red-600">High Risk</span>
          </div>
        )}
      </div>

      <div className="flex gap-2 relative z-10">
        <button
          onClick={onEdit}
          className="flex-grow bg-slate-100 hover:bg-slate-200 text-slate-700 py-2 rounded-lg font-bold text-sm transition-colors"
        >
          Edit Risk
        </button>
        <button
          onClick={onDelete}
          className="w-10 flex items-center justify-center bg-red-50 hover:bg-red-100 text-red-500 rounded-lg transition-colors"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
            />
          </svg>
        </button>
      </div>
    </div>
  );
};
