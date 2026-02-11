import React from 'react';
import type { IRiskRecordCreate, IAsset, IThreat } from '@shared/types';
import { generateId } from '../../../utils/helpers';

interface TabProps {
  record: IRiskRecordCreate & { assets: IAsset[] };
  updateRecord: (updates: Partial<IRiskRecordCreate & { assets: IAsset[] }>) => void;
}

const createEmptyThreat = (): IThreat => ({
  description: '',
  vulnerabilities: [''],
  assessment: '',
  owner: '',
  analysis: {
    assetCriticality: 1,
    likelihood: 1,
    impact: 1,
    existingControls: '',
    riskScore: 1,
    riskLevel: 'Low',
  },
  treatment: {
    option: 'Accept',
    controlDescription: '',
    annexAReference: ['A.5.1 – Policies for Information Security'],
  },
  review: {
    assetCriticality: 1,
    postLikelihood: 1,
    postImpact: 1,
    residualRisk: 1,
    postRiskLevel: 'Low',
  },
});

export const IdentificationTab: React.FC<TabProps> = ({
  record,
  updateRecord,
}) => {
  const addAsset = () => {
    const newAsset: IAsset = {
      _id: generateId(),
      name: '',
      threats: [],
    };
    updateRecord({ assets: [...record.assets, newAsset] });
  };

  const removeAsset = (assetId: string) => {
    updateRecord({
      assets: record.assets.filter((a) => a._id !== assetId),
    });
  };

  const updateAssetName = (assetIdx: number, name: string) => {
    const assets = [...record.assets];
    assets[assetIdx] = { ...assets[assetIdx], name };
    updateRecord({ assets });
  };

  const addThreat = (assetIdx: number) => {
    const assets = [...record.assets];
    assets[assetIdx] = {
      ...assets[assetIdx],
      threats: [
        ...assets[assetIdx].threats,
        { ...createEmptyThreat(), _id: generateId() },
      ],
    };
    updateRecord({ assets });
  };

  const removeThreat = (assetIdx: number, threatId: string) => {
    const assets = [...record.assets];
    assets[assetIdx] = {
      ...assets[assetIdx],
      threats: assets[assetIdx].threats.filter((t) => t._id !== threatId),
    };
    updateRecord({ assets });
  };

  const updateThreat = (
    assetIdx: number,
    threatIdx: number,
    updates: Partial<IThreat>
  ) => {
    const assets = [...record.assets];
    const threats = [...assets[assetIdx].threats];
    threats[threatIdx] = { ...threats[threatIdx], ...updates };
    assets[assetIdx] = { ...assets[assetIdx], threats };
    updateRecord({ assets });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <label className="block text-sm font-semibold text-slate-700 mb-2">
          General Risk ID
        </label>
        <input
          type="text"
          className="w-full px-4 py-2 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 transition-all outline-none"
          value={record.riskId}
          onChange={(e) => updateRecord({ riskId: e.target.value })}
          placeholder="e.g., R-2024-001"
        />
      </div>

      {record.assets.map((asset, assetIdx) => (
        <div
          key={asset._id || assetIdx}
          className="bg-white p-6 rounded-xl shadow-sm border border-slate-200"
        >
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-slate-800">
              Asset #{assetIdx + 1}
            </h3>
            <button
              onClick={() => removeAsset(asset._id || '')}
              className="text-red-500 hover:text-red-700 text-sm font-medium"
            >
              Remove Asset
            </button>
          </div>

          <input
            type="text"
            className="w-full px-4 py-2 mb-6 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none"
            value={asset.name}
            onChange={(e) => updateAssetName(assetIdx, e.target.value)}
            placeholder="Asset Name (e.g. Primary Database)"
          />

          <div className="space-y-4 pl-6 border-l-2 border-slate-100">
            {asset.threats.map((threat, threatIdx) => (
              <div
                key={threat._id || threatIdx}
                className="bg-slate-50 p-4 rounded-lg border border-slate-200"
              >
                <div className="flex justify-between mb-3">
                  <h4 className="font-semibold text-slate-700">
                    Threat #{threatIdx + 1}
                  </h4>
                  <button
                    onClick={() => removeThreat(assetIdx, threat._id || '')}
                    className="text-red-400 hover:text-red-600 text-xs"
                  >
                    Delete Threat
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                      Threat Owner
                    </label>
                    <input
                      type="text"
                      className="w-full px-3 py-2 text-sm rounded-md border border-slate-300"
                      placeholder="e.g. IT Security Lead"
                      value={threat.owner}
                      onChange={(e) =>
                        updateThreat(assetIdx, threatIdx, {
                          owner: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                      Vulnerabilities (Comma separated)
                    </label>
                    <input
                      className="w-full px-3 py-2 text-sm rounded-md border border-slate-300"
                      value={threat.vulnerabilities.join(', ')}
                      onChange={(e) =>
                        updateThreat(assetIdx, threatIdx, {
                          vulnerabilities: e.target.value
                            .split(',')
                            .map((v) => v.trim()),
                        })
                      }
                    />
                  </div>
                </div>

                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                  Threat Description
                </label>
                <textarea
                  className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 mb-3"
                  value={threat.description}
                  onChange={(e) =>
                    updateThreat(assetIdx, threatIdx, {
                      description: e.target.value,
                    })
                  }
                />

                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                  Risk Assessment Details
                </label>
                <textarea
                  className="w-full px-3 py-2 text-sm rounded-md border border-slate-300"
                  value={threat.assessment}
                  onChange={(e) =>
                    updateThreat(assetIdx, threatIdx, {
                      assessment: e.target.value,
                    })
                  }
                />
              </div>
            ))}

            <button
              onClick={() => addThreat(assetIdx)}
              className="w-full py-2 bg-blue-50 text-blue-600 rounded-lg text-sm font-semibold hover:bg-blue-100 border border-dashed border-blue-300"
            >
              + Add Threat to {asset.name || 'this asset'}
            </button>
          </div>
        </div>
      ))}

      <button
        onClick={addAsset}
        className="w-full py-4 bg-white text-slate-600 rounded-xl font-bold hover:bg-slate-50 border-2 border-dashed border-slate-300 transition-colors"
      >
        + Add New Asset
      </button>
    </div>
  );
};
