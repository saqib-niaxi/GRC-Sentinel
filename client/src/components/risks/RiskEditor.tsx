import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useRisk, useCreateRisk, useUpdateRisk } from '../../hooks/useRisks';
import { IdentificationTab } from './RiskTabs/IdentificationTab';
import { AnalysisTab } from './RiskTabs/AnalysisTab';
import { TreatmentTab } from './RiskTabs/TreatmentTab';
import { ReviewTab } from './RiskTabs/ReviewTab';
import { OwnersTab } from './RiskTabs/OwnersTab';
import { Button } from '../ui';
import toast from 'react-hot-toast';
import type { IRiskRecordCreate, IAsset } from '@shared/types';

const TABS = ['Identification', 'Analysis', 'Treatment', 'Review', 'Owners'];

const createEmptyRecord = (): IRiskRecordCreate & { assets: IAsset[] } => ({
  riskId: '',
  owner: '',
  assets: [],
});

export const RiskEditor: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const isNew = id === 'new';

  const { data: existingRisk, isLoading } = useRisk(isNew ? null : (id ?? null));
  const createRisk = useCreateRisk();
  const updateRisk = useUpdateRisk();

  const [record, setRecord] = useState<IRiskRecordCreate & { assets: IAsset[] }>(
    createEmptyRecord()
  );
  const [activeTab, setActiveTab] = useState(0);

  // Load existing risk data
  useEffect(() => {
    if (existingRisk?.data) {
      setRecord({
        riskId: existingRisk.data.riskId,
        owner: existingRisk.data.owner,
        assets: existingRisk.data.assets,
      });
    }
  }, [existingRisk]);

  const handleSave = async (andNavigate = false) => {
    if (!record.riskId.trim()) {
      toast.error('Risk ID is required before saving');
      setActiveTab(0);
      return;
    }
    try {
      if (isNew) {
        const result = await createRisk.mutateAsync(record);
        if (result.data) {
          if (andNavigate) {
            navigate('/dashboard');
          } else {
            navigate(`/risks/${result.data.id}`, { replace: true });
          }
        }
      } else if (id) {
        await updateRisk.mutateAsync({ id, data: record });
        if (andNavigate) {
          navigate('/dashboard');
        }
      }
    } catch {
      // Error handled by mutation's onError
    }
  };

  const updateRecord = (
    updates: Partial<IRiskRecordCreate & { assets: IAsset[] }>
  ) => {
    setRecord((prev) => ({ ...prev, ...updates }));
    // Auto-save on changes (debounced in production)
    if (!isNew && id) {
      updateRisk.mutate({ id, data: updates });
    }
  };

  const renderTab = () => {
    const props = { record, updateRecord };
    switch (activeTab) {
      case 0:
        return <IdentificationTab {...props} />;
      case 1:
        return <AnalysisTab {...props} />;
      case 2:
        return <TreatmentTab {...props} />;
      case 3:
        return <ReviewTab {...props} />;
      case 4:
        return <OwnersTab {...props} />;
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-4 mb-8">
        <button
          onClick={() => navigate('/dashboard')}
          className="p-2 hover:bg-slate-100 rounded-full text-slate-400 transition-colors"
        >
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M10 19l-7-7m0 0l7-7m-7 7h18"
            />
          </svg>
        </button>
        <div>
          <h2 className="text-2xl font-bold text-slate-800 leading-tight">
            {isNew ? 'New Risk Assessment' : `Editing ${record.riskId || 'Risk'}`}
          </h2>
          <p className="text-sm text-slate-400 italic font-medium tracking-tight">
            Enterprise Asset-Based Risk Model
          </p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex bg-white rounded-xl shadow-sm border border-slate-200 p-1 mb-6 sticky top-20 z-40 overflow-x-auto">
        {TABS.map((tab, idx) => (
          <button
            key={tab}
            onClick={() => setActiveTab(idx)}
            className={`flex-1 py-2.5 px-4 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${
              activeTab === idx
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-slate-500 hover:bg-slate-50'
            }`}
          >
            {idx + 1}. {tab}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="animate-in">{renderTab()}</div>

      {/* Navigation Footer */}
      <div className="mt-12 flex justify-between items-center py-6 border-t border-slate-200">
        <button
          onClick={() => navigate('/dashboard')}
          className="text-sm font-bold text-slate-400 hover:text-slate-600"
        >
          Cancel Changes
        </button>
        <div className="flex gap-4">
          {activeTab > 0 && (
            <Button
              variant="secondary"
              onClick={() => setActiveTab((prev) => prev - 1)}
            >
              Back
            </Button>
          )}
          <Button
            onClick={() => handleSave(false)}
            isLoading={createRisk.isPending || updateRisk.isPending}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            Save
          </Button>
          {activeTab < 4 ? (
            <Button onClick={() => setActiveTab((prev) => prev + 1)}>
              Next Section
            </Button>
          ) : (
            <Button
              onClick={() => handleSave(true)}
              isLoading={createRisk.isPending || updateRisk.isPending}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              Save & Return to Dashboard
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
