import React from 'react';
import type { IRiskRecordCreate, IAsset, IThreat } from '@shared/types';
import { RANGE_27, RANGE_3 } from '../../../utils/constants';
import { calculateRiskScore, determineRiskLevel } from '../../../utils/helpers';

interface TabProps {
  record: IRiskRecordCreate & { assets: IAsset[] };
  updateRecord: (updates: Partial<IRiskRecordCreate & { assets: IAsset[] }>) => void;
}

export const AnalysisTab: React.FC<TabProps> = ({ record, updateRecord }) => {
  const handleAnalysisChange = (
    assetIdx: number,
    threatIdx: number,
    field: string,
    value: number | string
  ) => {
    const assets = [...record.assets];
    const threats = [...assets[assetIdx].threats];
    const threat = { ...threats[threatIdx] };

    const newAnalysis = { ...threat.analysis, [field]: value };

    // Recalculate risk score
    newAnalysis.riskScore = calculateRiskScore(
      newAnalysis.assetCriticality,
      newAnalysis.likelihood,
      newAnalysis.impact
    );
    newAnalysis.riskLevel = determineRiskLevel(newAnalysis.riskScore);

    threat.analysis = newAnalysis;
    threats[threatIdx] = threat;
    assets[assetIdx] = { ...assets[assetIdx], threats };
    updateRecord({ assets });
  };

  return (
    <div className="space-y-6">
      {record.assets.map((asset, assetIdx) => (
        <div
          key={asset._id || assetIdx}
          className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm"
        >
          <h3 className="text-lg font-bold text-blue-600 mb-4">
            {asset.name || 'Unnamed Asset'}
          </h3>

          <div className="space-y-6">
            {asset.threats.map((threat, threatIdx) => (
              <div
                key={threat._id || threatIdx}
                className="p-5 bg-slate-50 rounded-lg border border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-4"
              >
                <div className="md:col-span-4 flex justify-between items-center">
                  <h4 className="font-semibold text-slate-800">
                    Threat: {threat.description || 'No description'}
                  </h4>
                  <span className="text-xs bg-slate-200 px-2 py-1 rounded font-bold text-slate-600">
                    Owner: {threat.owner || 'Unassigned'}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                    Asset Criticality
                  </label>
                  <select
                    className="w-full px-3 py-2 rounded border border-slate-300 bg-white"
                    value={threat.analysis.assetCriticality}
                    onChange={(e) =>
                      handleAnalysisChange(
                        assetIdx,
                        threatIdx,
                        'assetCriticality',
                        Number(e.target.value)
                      )
                    }
                  >
                    {RANGE_27.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                    Likelihood
                  </label>
                  <select
                    className="w-full px-3 py-2 rounded border border-slate-300 bg-white"
                    value={threat.analysis.likelihood}
                    onChange={(e) =>
                      handleAnalysisChange(
                        assetIdx,
                        threatIdx,
                        'likelihood',
                        Number(e.target.value)
                      )
                    }
                  >
                    {RANGE_27.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                    Impact
                  </label>
                  <select
                    className="w-full px-3 py-2 rounded border border-slate-300 bg-white"
                    value={threat.analysis.impact}
                    onChange={(e) =>
                      handleAnalysisChange(
                        assetIdx,
                        threatIdx,
                        'impact',
                        Number(e.target.value)
                      )
                    }
                  >
                    {RANGE_3.map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col justify-end">
                  <div
                    className={`p-2 rounded text-center font-bold ${
                      threat.analysis.riskLevel === 'High'
                        ? 'bg-red-100 text-red-700 border border-red-200'
                        : threat.analysis.riskLevel === 'Medium'
                        ? 'bg-orange-100 text-orange-700 border border-orange-200'
                        : 'bg-green-100 text-green-700 border border-green-200'
                    }`}
                  >
                    Score: {threat.analysis.riskScore} (
                    {threat.analysis.riskLevel})
                  </div>
                </div>

                <div className="md:col-span-4">
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                    Existing Controls
                  </label>
                  <textarea
                    className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 bg-white"
                    placeholder="Describe any currently active controls..."
                    value={threat.analysis.existingControls}
                    onChange={(e) =>
                      handleAnalysisChange(
                        assetIdx,
                        threatIdx,
                        'existingControls',
                        e.target.value
                      )
                    }
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};
