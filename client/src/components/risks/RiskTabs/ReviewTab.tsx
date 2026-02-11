import React from 'react';
import type { IRiskRecordCreate, IAsset } from '@shared/types';
import { RANGE_27, RANGE_3 } from '../../../utils/constants';
import { calculateRiskScore, determineRiskLevel } from '../../../utils/helpers';

interface TabProps {
  record: IRiskRecordCreate & { assets: IAsset[] };
  updateRecord: (updates: Partial<IRiskRecordCreate & { assets: IAsset[] }>) => void;
}

export const ReviewTab: React.FC<TabProps> = ({ record, updateRecord }) => {
  const handleReviewChange = (
    assetIdx: number,
    threatIdx: number,
    field: string,
    value: number
  ) => {
    const assets = [...record.assets];
    const threats = [...assets[assetIdx].threats];
    const threat = { ...threats[threatIdx] };

    const newReview = { ...threat.review, [field]: value };

    // Recalculate residual risk
    newReview.residualRisk = calculateRiskScore(
      newReview.assetCriticality,
      newReview.postLikelihood,
      newReview.postImpact
    );
    newReview.postRiskLevel = determineRiskLevel(newReview.residualRisk);

    threat.review = newReview;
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
                <div className="md:col-span-4 flex justify-between border-b border-slate-200 pb-2">
                  <h4 className="font-semibold text-slate-800">
                    Threat: {threat.description}
                  </h4>
                  <div className="text-right">
                    <span className="block text-xs font-bold text-slate-400">
                      Owner: {threat.owner || 'Unassigned'}
                    </span>
                    <span className="text-xs font-bold text-slate-400">
                      Initial Risk: {threat.analysis.riskLevel} (
                      {threat.analysis.riskScore})
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                    Asset Criticality
                  </label>
                  <select
                    className="w-full px-3 py-2 rounded border border-slate-300 bg-white"
                    value={threat.review.assetCriticality}
                    onChange={(e) =>
                      handleReviewChange(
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
                    Post-Likelihood
                  </label>
                  <select
                    className="w-full px-3 py-2 rounded border border-slate-300 bg-white"
                    value={threat.review.postLikelihood}
                    onChange={(e) =>
                      handleReviewChange(
                        assetIdx,
                        threatIdx,
                        'postLikelihood',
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
                    Post-Impact
                  </label>
                  <select
                    className="w-full px-3 py-2 rounded border border-slate-300 bg-white"
                    value={threat.review.postImpact}
                    onChange={(e) =>
                      handleReviewChange(
                        assetIdx,
                        threatIdx,
                        'postImpact',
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
                      threat.review.postRiskLevel === 'High'
                        ? 'bg-red-100 text-red-700 border border-red-200'
                        : threat.review.postRiskLevel === 'Medium'
                        ? 'bg-orange-100 text-orange-700 border border-orange-200'
                        : 'bg-green-100 text-green-700 border border-green-200'
                    }`}
                  >
                    Res: {threat.review.residualRisk} (
                    {threat.review.postRiskLevel})
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};
