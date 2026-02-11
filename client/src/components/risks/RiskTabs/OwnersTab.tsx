import React from 'react';
import type { IRiskRecordCreate, IAsset } from '@shared/types';

interface TabProps {
  record: IRiskRecordCreate & { assets: IAsset[] };
  updateRecord: (updates: Partial<IRiskRecordCreate & { assets: IAsset[] }>) => void;
}

export const OwnersTab: React.FC<TabProps> = ({ record, updateRecord }) => {
  return (
    <div className="bg-white p-8 rounded-xl border border-slate-200 max-w-2xl mx-auto shadow-lg">
      <h3 className="text-xl font-bold text-slate-800 mb-6 text-center">
        Assign General Risk Ownership
      </h3>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-2">
            Primary Risk/Process Owner
          </label>
          <input
            type="text"
            className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none shadow-inner"
            placeholder="Name or Department..."
            value={record.owner}
            onChange={(e) => updateRecord({ owner: e.target.value })}
          />
        </div>

        <div className="bg-blue-50 p-6 rounded-lg border border-blue-100">
          <p className="text-sm text-blue-700 leading-relaxed italic">
            "The General Risk Owner is responsible for overarching risk
            acceptance and strategic oversight. Individual Threat Owners
            (defined in identification) handle tactical control execution."
          </p>
        </div>

        {/* Summary of all owners */}
        <div className="mt-6">
          <h4 className="text-sm font-bold text-slate-600 uppercase mb-3">
            Ownership Summary
          </h4>
          <div className="bg-slate-50 rounded-lg p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">General Risk Owner:</span>
              <span className="font-semibold text-slate-800">
                {record.owner || 'Not assigned'}
              </span>
            </div>

            {record.assets.map((asset, assetIdx) => (
              <div key={asset._id || assetIdx} className="ml-4">
                <div className="text-xs font-bold text-slate-400 uppercase mt-2">
                  {asset.name || `Asset ${assetIdx + 1}`}
                </div>
                {asset.threats.map((threat, threatIdx) => (
                  <div
                    key={threat._id || threatIdx}
                    className="flex justify-between text-xs ml-4 py-1"
                  >
                    <span className="text-slate-500 truncate max-w-[200px]">
                      {threat.description || `Threat ${threatIdx + 1}`}
                    </span>
                    <span className="font-medium text-slate-700">
                      {threat.owner || 'Unassigned'}
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
