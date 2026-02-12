import React, { useRef } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useRisks, useImportRisks } from '../../hooks/useRisks';
import { Button } from '../ui';
import { exportToWorkbook, parseSpreadsheetData } from '../../utils/helpers';
import * as XLSX from 'xlsx';
import toast from 'react-hot-toast';

export const WorkbookView: React.FC = () => {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { data: risksData, isLoading } = useRisks();
  const importRisks = useImportRisks();

  const risks = risksData?.data || [];

  const flattenedData = risks.flatMap((record) =>
    record.assets.flatMap((asset) =>
      asset.threats.map((threat) => ({
        'Risk ID.': record.riskId,
        'Asset Name': asset.name,
        'Threat': threat.description,
        'Threat Owner': threat.owner,
        'Vulnerabilities': threat.vulnerabilities.join('; '),
        'Risk Assessment': threat.assessment,
        'Asset Criticality': threat.analysis.assetCriticality,
        'Likelihood': threat.analysis.likelihood,
        'Impact': threat.analysis.impact,
        'Risk Score': threat.analysis.riskScore,
        'Existing Controls': threat.analysis.existingControls,
        'Risk Level': threat.analysis.riskLevel,
        'Treatment option chosen': threat.treatment.option,
        'Control Description': threat.treatment.controlDescription,
        'Annex A Reference 2022': threat.treatment.annexAReference.join(', '),
        'Asset Criticality (Post)': threat.review.assetCriticality,
        'Post-treatment Likelihood': threat.review.postLikelihood,
        'Post-treatment Impact': threat.review.postImpact,
        'Residual Risk': threat.review.residualRisk,
        'Post-treatment Risk Level': threat.review.postRiskLevel,
        'General Risk Owner': record.owner,
      }))
    )
  );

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
          toast.error('Failed to parse the file.');
        }
      };
      reader.readAsBinaryString(file);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64 bg-slate-800">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-4 bg-slate-800 min-h-screen">
      <div className="flex justify-between items-center mb-4 text-white">
        <h2 className="text-xl font-bold flex items-center gap-2">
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
              d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          Workbook Spreadsheet Preview
        </h2>
        <div className="flex gap-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            className="hidden"
            accept=".xlsx, .xls, .csv"
          />
          <Button onClick={() => fileInputRef.current?.click()}>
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
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0l-4 4m4-4v12"
              />
            </svg>
            {importRisks.isPending ? 'Importing...' : 'Upload Workbook'}
          </Button>
          <Button
            onClick={() =>
              exportToWorkbook(risks, 'risk_assessment_export.xlsx')
            }
            className="bg-emerald-600 hover:bg-emerald-700"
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
                d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            Export Workbook
          </Button>
        </div>
      </div>

      <div className="w-full overflow-x-auto shadow-2xl rounded border border-slate-700 bg-white">
        <table className="w-full text-center border-collapse table-fixed min-w-[2400px]">
          <thead>
            <tr className="bg-[#1e293b] text-white">
              <th
                colSpan={21}
                className="py-4 text-3xl font-black uppercase tracking-[0.25em] border-b border-slate-600"
              >
                ASSET BASED - RISK ASSESSMENT
              </th>
            </tr>

            <tr className="text-white font-black text-sm uppercase tracking-wider">
              <th
                colSpan={6}
                className="bg-[#334155] border-r border-slate-600 py-3 shadow-inner"
              >
                Risk Identification
              </th>
              <th
                colSpan={6}
                className="bg-[#d97706] border-r border-slate-600 py-3 shadow-inner"
              >
                Risk Analysis
              </th>
              <th
                colSpan={3}
                className="bg-[#b91c1c] border-r border-slate-600 py-3 shadow-inner"
              >
                Risk Treatment
              </th>
              <th
                colSpan={5}
                className="bg-[#059669] border-r border-slate-600 py-3 shadow-inner"
              >
                Treatment Review
              </th>
              <th colSpan={1} className="bg-[#60a5fa] py-3 text-slate-900 shadow-inner">
                Owners
              </th>
            </tr>

            <tr className="bg-[#475569] text-white text-[11px] font-bold uppercase leading-tight border-b border-slate-600">
              <th className="px-2 py-4 border-r border-slate-500 w-28">Risk ID.</th>
              <th className="px-2 py-4 border-r border-slate-500 w-48">Asset Name</th>
              <th className="px-2 py-4 border-r border-slate-500 w-64">Threat</th>
              <th className="px-2 py-4 border-r border-slate-500 w-48">Threat Owner</th>
              <th className="px-2 py-4 border-r border-slate-500 w-64">Vulnerabilities</th>
              <th className="px-2 py-4 border-r border-slate-500 w-64">Risk assessment</th>
              <th className="px-2 py-4 border-r border-slate-500 w-24 bg-[#fbbf24] text-slate-900">Asset Crit.</th>
              <th className="px-2 py-4 border-r border-slate-500 w-24 bg-[#fbbf24] text-slate-900">Likelihood</th>
              <th className="px-2 py-4 border-r border-slate-500 w-24 bg-[#fbbf24] text-slate-900">Impact</th>
              <th className="px-2 py-4 border-r border-slate-500 w-24 bg-[#fbbf24] text-slate-900 font-black underline">Risk Score</th>
              <th className="px-2 py-4 border-r border-slate-500 w-64 bg-[#fbbf24] text-slate-900">Existing Controls</th>
              <th className="px-2 py-4 border-r border-slate-500 w-28 bg-[#fbbf24] text-slate-900">Risk Level</th>
              <th className="px-2 py-4 border-r border-slate-500 w-36 bg-[#f87171] text-white">Treatment Option</th>
              <th className="px-2 py-4 border-r border-slate-500 w-64 bg-[#f87171] text-white">Control Desc.</th>
              <th className="px-2 py-4 border-r border-slate-500 w-52 bg-[#f87171] text-white">Annex A Ref.</th>
              <th className="px-2 py-4 border-r border-slate-500 w-24 bg-[#34d399] text-slate-900">Asset Crit.</th>
              <th className="px-2 py-4 border-r border-slate-500 w-24 bg-[#34d399] text-slate-900">Post-Likelihood</th>
              <th className="px-2 py-4 border-r border-slate-500 w-24 bg-[#34d399] text-slate-900">Post-Impact</th>
              <th className="px-2 py-4 border-r border-slate-500 w-24 bg-[#34d399] text-slate-900 font-black underline">Residual Risk</th>
              <th className="px-2 py-4 border-r border-slate-500 w-28 bg-[#34d399] text-slate-900">Post Risk Lvl</th>
              <th className="px-2 py-4 bg-[#93c5fd] text-slate-900 w-40 font-black">General Owner</th>
            </tr>
          </thead>
          <tbody className="text-[12px] font-medium text-slate-800 divide-y divide-slate-200">
            {flattenedData.length === 0 ? (
              <tr className="bg-slate-50">
                <td colSpan={21} className="py-24 text-center">
                  <div className="flex flex-col items-center gap-3">
                    <svg
                      className="w-12 h-12 text-slate-300"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
                      />
                    </svg>
                    <span className="text-slate-400 font-bold text-lg">
                      No data available for preview.
                    </span>
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="text-blue-600 hover:underline font-bold"
                    >
                      Upload spreadsheet now &rarr;
                    </button>
                  </div>
                </td>
              </tr>
            ) : (
              flattenedData.map((row, idx) => (
                <tr
                  key={idx}
                  className="hover:bg-slate-50 transition-colors group"
                >
                  <td className="px-2 py-3 border-r border-slate-200 font-bold bg-slate-50/30 group-hover:bg-blue-50/50">
                    {row['Risk ID.']}
                  </td>
                  <td className="px-2 py-3 border-r border-slate-200 text-left bg-white">
                    {row['Asset Name']}
                  </td>
                  <td className="px-2 py-3 border-r border-slate-200 text-left bg-white font-bold text-slate-900 leading-tight">
                    {row['Threat']}
                  </td>
                  <td className="px-2 py-3 border-r border-slate-200 text-left bg-white italic text-slate-500">
                    {row['Threat Owner'] || '-'}
                  </td>
                  <td className="px-2 py-3 border-r border-slate-200 text-left bg-white text-[10px] leading-snug">
                    {row['Vulnerabilities']}
                  </td>
                  <td className="px-2 py-3 border-r border-slate-200 text-left bg-white text-[10px] italic">
                    {row['Risk Assessment']}
                  </td>
                  <td className="px-2 py-3 border-r border-slate-200 bg-orange-50/30">
                    {row['Asset Criticality']}
                  </td>
                  <td className="px-2 py-3 border-r border-slate-200 bg-orange-50/30">
                    {row['Likelihood']}
                  </td>
                  <td className="px-2 py-3 border-r border-slate-200 bg-orange-50/30">
                    {row['Impact']}
                  </td>
                  <td className="px-2 py-3 border-r border-slate-200 font-black bg-orange-100/50 text-orange-900">
                    {row['Risk Score']}
                  </td>
                  <td className="px-2 py-3 border-r border-slate-200 text-left bg-orange-50/30 text-[10px]">
                    {row['Existing Controls']}
                  </td>
                  <td className="px-2 py-3 border-r border-slate-200 bg-orange-50/30">
                    <span
                      className={`px-2 py-1 rounded text-[10px] font-black uppercase tracking-tighter ${
                        row['Risk Level'] === 'High'
                          ? 'bg-red-600 text-white'
                          : row['Risk Level'] === 'Medium'
                          ? 'bg-amber-500 text-white'
                          : 'bg-emerald-600 text-white'
                      }`}
                    >
                      {row['Risk Level']}
                    </span>
                  </td>
                  <td className="px-2 py-3 border-r border-slate-200 font-black text-red-700 bg-red-50/30">
                    {row['Treatment option chosen']}
                  </td>
                  <td className="px-2 py-3 border-r border-slate-200 text-left bg-red-50/30 text-[10px] leading-tight">
                    {row['Control Description']}
                  </td>
                  <td className="px-2 py-3 border-r border-slate-200 text-left bg-red-50/30">
                    <div className="flex flex-wrap gap-1">
                      {row['Annex A Reference 2022']
                        .split(', ')
                        .filter(Boolean)
                        .map((tag, i) => (
                          <span
                            key={i}
                            className="bg-slate-200 border border-slate-300 px-1 rounded text-[9px] whitespace-nowrap text-slate-700"
                          >
                            {tag.split(' – ')[0]}
                          </span>
                        ))}
                    </div>
                  </td>
                  <td className="px-2 py-3 border-r border-slate-200 bg-emerald-50/30">
                    {row['Asset Criticality (Post)']}
                  </td>
                  <td className="px-2 py-3 border-r border-slate-200 bg-emerald-50/30">
                    {row['Post-treatment Likelihood']}
                  </td>
                  <td className="px-2 py-3 border-r border-slate-200 bg-emerald-50/30">
                    {row['Post-treatment Impact']}
                  </td>
                  <td className="px-2 py-3 border-r border-slate-200 font-black bg-emerald-100 text-emerald-900">
                    {row['Residual Risk']}
                  </td>
                  <td className="px-2 py-3 border-r border-slate-200 bg-emerald-50/30">
                    <span
                      className={`px-2 py-1 rounded text-[10px] font-black uppercase tracking-tighter ${
                        row['Post-treatment Risk Level'] === 'High'
                          ? 'bg-red-600 text-white'
                          : row['Post-treatment Risk Level'] === 'Medium'
                          ? 'bg-amber-500 text-white'
                          : 'bg-emerald-600 text-white'
                      }`}
                    >
                      {row['Post-treatment Risk Level']}
                    </span>
                  </td>
                  <td className="px-2 py-3 font-black text-blue-900 bg-blue-50/50 group-hover:bg-blue-100 transition-colors uppercase italic">
                    {row['General Risk Owner']}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
