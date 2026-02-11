export type RiskLevel = 'Low' | 'Medium' | 'High';
export type TreatmentOption = 'Accept' | 'Mitigate' | 'Transfer' | 'Avoid' | 'Share';

export interface IThreatAnalysis {
  assetCriticality: number;
  likelihood: number;
  impact: number;
  existingControls: string;
  riskScore: number;
  riskLevel: RiskLevel;
}

export interface IThreatTreatment {
  option: TreatmentOption;
  controlDescription: string;
  annexAReference: string[];
}

export interface IThreatReview {
  assetCriticality: number;
  postLikelihood: number;
  postImpact: number;
  residualRisk: number;
  postRiskLevel: RiskLevel;
}

export interface IThreat {
  _id?: string;
  description: string;
  vulnerabilities: string[];
  assessment: string;
  owner: string;
  analysis: IThreatAnalysis;
  treatment: IThreatTreatment;
  review: IThreatReview;
}

export interface IAsset {
  _id?: string;
  name: string;
  threats: IThreat[];
}

export interface IRiskRecord {
  _id: string;
  riskId: string;
  userId: string;
  owner: string;
  assets: IAsset[];
  createdAt: Date;
  updatedAt: Date;
}

export interface IRiskRecordCreate {
  riskId: string;
  owner: string;
  assets: IAsset[];
}

export interface IRiskRecordUpdate {
  riskId?: string;
  owner?: string;
  assets?: IAsset[];
}

export interface IRiskRecordResponse {
  id: string;
  riskId: string;
  userId: string;
  owner: string;
  assets: IAsset[];
  createdAt: string;
  updatedAt: string;
}

export interface IRiskQueryParams {
  page?: number;
  limit?: number;
  sort?: string;
  search?: string;
  riskLevel?: RiskLevel;
  owner?: string;
}
