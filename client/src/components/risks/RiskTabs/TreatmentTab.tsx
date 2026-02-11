import React, { useState } from 'react';
import type { IRiskRecordCreate, IAsset, TreatmentOption } from '@shared/types';
import { ANNEX_A_2022, TREATMENT_OPTIONS } from '../../../utils/constants';

interface TabProps {
  record: IRiskRecordCreate & { assets: IAsset[] };
  updateRecord: (updates: Partial<IRiskRecordCreate & { assets: IAsset[] }>) => void;
}

export const TreatmentTab: React.FC<TabProps> = ({ record, updateRecord }) => {
  const [manualControl, setManualControl] = useState('');

  const updateTreatment = (
    assetIdx: number,
    threatIdx: number,
    field: string,
    value: string | string[]
  ) => {
    const assets = [...record.assets];
    const threats = [...assets[assetIdx].threats];
    threats[threatIdx] = {
      ...threats[threatIdx],
      treatment: { ...threats[threatIdx].treatment, [field]: value },
    };
    assets[assetIdx] = { ...assets[assetIdx], threats };
    updateRecord({ assets });
  };

  const toggleAnnexA = (
    assetIdx: number,
    threatIdx: number,
    control: string
  ) => {
    const threat = record.assets[assetIdx].threats[threatIdx];
    let newRefs = [...threat.treatment.annexAReference];

    if (newRefs.includes(control)) {
      newRefs = newRefs.filter((r) => r !== control);
    } else {
      newRefs.push(control);
    }

    updateTreatment(assetIdx, threatIdx, 'annexAReference', newRefs);
  };

  const addManualControl = (assetIdx: number, threatIdx: number) => {
    if (!manualControl.trim()) return;
    const threat = record.assets[assetIdx].threats[threatIdx];
    const newRefs = [...threat.treatment.annexAReference, manualControl.trim()];
    updateTreatment(assetIdx, threatIdx, 'annexAReference', newRefs);
    setManualControl('');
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
                className="p-5 bg-slate-50 rounded-lg border border-slate-200 space-y-4"
              >
                <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                  <h4 className="font-semibold text-slate-800">
                    Threat: {threat.description}
                  </h4>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">
                    Owner: {threat.owner || 'Unassigned'}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2">
                      Treatment Option
                    </label>
                    <select
                      className="w-full px-3 py-2 rounded border border-slate-300 bg-white"
                      value={threat.treatment.option}
                      onChange={(e) =>
                        updateTreatment(
                          assetIdx,
                          threatIdx,
                          'option',
                          e.target.value as TreatmentOption
                        )
                      }
                    >
                      {TREATMENT_OPTIONS.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>

                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2 mt-4">
                      Control Description
                    </label>
                    <textarea
                      className="w-full px-3 py-2 text-sm rounded-md border border-slate-300 bg-white h-32"
                      placeholder="Detail the control strategy..."
                      value={threat.treatment.controlDescription}
                      onChange={(e) =>
                        updateTreatment(
                          assetIdx,
                          threatIdx,
                          'controlDescription',
                          e.target.value
                        )
                      }
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-500 uppercase mb-2">
                      Annex A References (Multi-select)
                    </label>
                    <div className="border border-slate-300 rounded-lg bg-white overflow-hidden flex flex-col h-[200px]">
                      <div className="overflow-y-auto p-2 space-y-1">
                        {ANNEX_A_2022.filter(
                          (a) => a !== 'Other (Manually Specify)'
                        ).map((a) => {
                          const isHeader = !a.startsWith('A.');
                          if (isHeader)
                            return (
                              <div
                                key={a}
                                className="text-[10px] font-black text-slate-400 uppercase pt-2 pb-1 bg-slate-50 px-2 sticky top-0"
                              >
                                {a}
                              </div>
                            );
                          return (
                            <label
                              key={a}
                              className="flex items-center gap-2 p-1.5 hover:bg-blue-50 rounded cursor-pointer transition-colors"
                            >
                              <input
                                type="checkbox"
                                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                                checked={threat.treatment.annexAReference.includes(
                                  a
                                )}
                                onChange={() =>
                                  toggleAnnexA(assetIdx, threatIdx, a)
                                }
                              />
                              <span className="text-xs text-slate-700">{a}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mt-4">
                      <label className="block text-xs font-bold text-slate-500 uppercase mb-2">
                        Manual Entry / Custom References
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          className="flex-grow px-3 py-1.5 text-sm rounded border border-slate-300"
                          placeholder="Type custom control ID..."
                          value={manualControl}
                          onChange={(e) => setManualControl(e.target.value)}
                          onKeyDown={(e) =>
                            e.key === 'Enter' &&
                            addManualControl(assetIdx, threatIdx)
                          }
                        />
                        <button
                          onClick={() =>
                            addManualControl(assetIdx, threatIdx)
                          }
                          className="px-4 py-1.5 bg-slate-800 text-white text-xs font-bold rounded hover:bg-slate-700"
                        >
                          Add
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {threat.treatment.annexAReference.map((ref) => (
                        <span
                          key={ref}
                          className="bg-blue-100 text-blue-700 px-2 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 border border-blue-200"
                        >
                          {ref.split(' – ')[0]}
                          <button
                            onClick={() =>
                              toggleAnnexA(assetIdx, threatIdx, ref)
                            }
                            className="hover:text-red-500"
                          >
                            &times;
                          </button>
                        </span>
                      ))}
                    </div>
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
