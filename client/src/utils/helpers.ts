import type { RiskLevel, IRiskRecordCreate, TreatmentOption, IAsset } from '@shared/types';

export const calculateRiskScore = (
  criticality: number,
  likelihood: number,
  impact: number
): number => {
  return (criticality || 0) * (likelihood || 0) * (impact || 0);
};

export const determineRiskLevel = (score: number): RiskLevel => {
  if (score <= 6) return 'Low';
  if (score <= 12) return 'Medium';
  return 'High';
};

export const generateId = () => Math.random().toString(36).substr(2, 9);

export const downloadJson = (data: unknown, filename: string) => {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

export const downloadCsv = (data: Blob, filename: string) => {
  const url = URL.createObjectURL(data);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

export const exportToCSV = (flattenedData: Record<string, unknown>[], filename: string) => {
  if (flattenedData.length === 0) return;
  const headers = Object.keys(flattenedData[0]);
  const csvRows = [
    headers.join(','),
    ...flattenedData.map((row) =>
      headers.map((fieldName) => JSON.stringify(row[fieldName] || '')).join(',')
    ),
  ];
  const csvString = csvRows.join('\n');
  const blob = new Blob([csvString], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

export const parseSpreadsheetData = (
  data: Record<string, unknown>[],
  _userId: string
): IRiskRecordCreate[] => {
  const recordsMap: Record<string, IRiskRecordCreate & { assets: IAsset[] }> = {};

  data.forEach((row) => {
    const getVal = (possibleKeys: string[]) => {
      const key = possibleKeys.find((k) => row[k] !== undefined);
      return key ? row[key] : undefined;
    };

    const riskId = String(getVal(['Risk ID.', 'Risk ID', 'ID']) || 'IMPORTED');
    const assetName = String(getVal(['Asset Name', 'Asset']) || 'Unnamed Asset');
    const threatDesc = String(getVal(['Threat', 'Threat Description']) || 'New Threat');
    const owner = String(getVal(['General Risk Owner', 'Owner']) || '');

    if (!recordsMap[riskId]) {
      recordsMap[riskId] = {
        riskId,
        owner,
        assets: [],
      };
    }

    const record = recordsMap[riskId];
    let asset = record.assets.find((a) => a.name === assetName);

    if (!asset) {
      asset = {
        name: assetName,
        threats: [],
      };
      record.assets.push(asset);
    }

    const score = Number(getVal(['Risk Score'])) || 0;
    const resScore = Number(getVal(['Residual Risk'])) || 0;

    asset.threats.push({
      description: threatDesc,
      vulnerabilities: String(getVal(['Vulnerabilities']) || '')
        .split(';')
        .map((v) => v.trim())
        .filter((v) => v),
      assessment: String(getVal(['Risk Assessment']) || ''),
      owner: String(getVal(['Threat Owner']) || ''),
      analysis: {
        assetCriticality: Number(getVal(['Asset Criticality'])) || 1,
        likelihood: Number(getVal(['Likelihood'])) || 1,
        impact: Number(getVal(['Impact'])) || 1,
        existingControls: String(getVal(['Existing Controls']) || ''),
        riskScore: score,
        riskLevel: determineRiskLevel(score),
      },
      treatment: {
        option: (getVal(['Treatment option chosen']) as TreatmentOption) || 'Accept',
        controlDescription: String(getVal(['Control Description']) || ''),
        annexAReference: String(getVal(['Annex A Reference 2022']) || '')
          .split(',')
          .map((r) => r.trim())
          .filter((r) => r),
      },
      review: {
        assetCriticality: Number(getVal(['Asset Criticality (Post)'])) || 1,
        postLikelihood: Number(getVal(['Post-treatment Likelihood'])) || 1,
        postImpact: Number(getVal(['Post-treatment Impact'])) || 1,
        residualRisk: resScore,
        postRiskLevel: determineRiskLevel(resScore),
      },
    });
  });

  return Object.values(recordsMap);
};
