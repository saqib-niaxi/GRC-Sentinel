import React, { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useRisks, useDeleteRisk, useImportRisks } from '../../hooks/useRisks';
import { RiskCard } from './RiskCard';
import { StatsWidget } from './StatsWidget';
import { Button } from '../ui';
import { riskService } from '../../services/risk.service';
import { parseSpreadsheetData, downloadJson, downloadCsv } from '../../utils/helpers';
import * as XLSX from 'xlsx';
import toast from 'react-hot-toast';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: risksData, isLoading } = useRisks();
  const deleteRisk = useDeleteRisk();
  const importRisks = useImportRisks();

  const risks = risksData?.data || [];

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const reader = new FileReader();
      reader.onload = async (evt) => {
        try {
          const bstr = evt.target?.result;
          const wb = XLSX.read(bstr, { type: 'binary' });
          const wsname = wb.SheetNames[0];
          const ws = wb.Sheets[wsname];

          const data = XLSX.utils.sheet_to_json(ws, { range: 2 });
          const importedRecords = parseSpreadsheetData(
            data as Record<string, unknown>[],
            user?.id || ''
          );

          await importRisks.mutateAsync(importedRecords);
        } catch (err) {
          console.error('Import failed:', err);
          toast.error(
            'Failed to parse the file. Please ensure it matches the required template.'
          );
        }
      };
      reader.readAsBinaryString(file);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleExport = async (format: 'json' | 'csv') => {
    try {
      if (format === 'csv') {
        const data = await riskService.export('csv');
        downloadCsv(data as Blob, `grc_export_${user?.id}.csv`);
      } else {
        const response = await riskService.export('json');
        if (response.success && response.data) {
          downloadJson(response.data, `grc_export_${user?.id}.json`);
        }
      }
      toast.success('Export successful');
    } catch {
      toast.error('Export failed');
    }
  };

  const handleDelete = (id: string) => {
    if (confirm('Permanently delete this risk record from the database?')) {
      deleteRisk.mutate(id);
    }
  };

  // Calculate stats
  const totalThreats = risks.reduce(
    (sum, r) => sum + r.assets.reduce((s, a) => s + a.threats.length, 0),
    0
  );

  const highRisks = risks.filter((r) =>
    r.assets.some((a) =>
      a.threats.some((t) => t.analysis.riskLevel === 'High')
    )
  ).length;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-800">Risk Inventory</h2>
          <p className="text-slate-500">
            Managing your secure records, {user?.name}.
          </p>
        </div>
        <div className="flex gap-3">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            className="hidden"
            accept=".xlsx, .xls, .csv"
          />
          <Button
            variant="secondary"
            onClick={() => fileInputRef.current?.click()}
            disabled={importRisks.isPending}
          >
            <svg
              className="w-4 h-4 mr-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
              />
            </svg>
            {importRisks.isPending ? 'Processing...' : 'Import Workbook'}
          </Button>
          <Button variant="secondary" onClick={() => handleExport('json')}>
            <svg
              className="w-4 h-4 mr-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
              />
            </svg>
            Export Data
          </Button>
        </div>
      </div>

      {/* Stats Widgets */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <StatsWidget
          label="Total Risk Records"
          value={risks.length}
          icon="document"
        />
        <StatsWidget
          label="Total Threats"
          value={totalThreats}
          icon="warning"
        />
        <StatsWidget
          label="High Risk Items"
          value={highRisks}
          icon="alert"
          variant="danger"
        />
      </div>

      {risks.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-slate-200 shadow-inner">
          <div className="bg-slate-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-10 h-10 text-slate-300"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <h3 className="text-xl font-bold text-slate-700 mb-2">
            Workspace is Ready
          </h3>
          <p className="text-slate-500 mb-6 max-w-sm mx-auto">
            You haven't created any risk assessments yet. Start fresh or import
            an existing Excel workbook.
          </p>
          <div className="flex justify-center gap-4">
            <Button onClick={() => navigate('/risks/new')}>Launch Wizard</Button>
            <Button
              variant="secondary"
              onClick={() => fileInputRef.current?.click()}
            >
              Import Excel
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {risks.map((risk) => (
            <RiskCard
              key={risk.id}
              risk={risk}
              onEdit={() => navigate(`/risks/${risk.id}`)}
              onDelete={() => handleDelete(risk.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
};
