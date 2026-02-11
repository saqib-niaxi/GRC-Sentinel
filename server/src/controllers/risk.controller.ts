import { Request, Response, NextFunction } from 'express';
import { riskService } from '../services/risk.service.js';
import { createError } from '../middleware/errorHandler.middleware.js';
import type { IRiskQueryParams } from '@grc-sentinel/shared';

// Helper to get client info
const getClientInfo = (req: Request) => ({
  ipAddress: req.ip || req.socket.remoteAddress || 'unknown',
  userAgent: req.get('User-Agent') || 'unknown',
});

export const riskController = {
  /**
   * GET /api/risks
   * List risks with pagination and filtering
   */
  async getAllRisks(req: Request, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const query: IRiskQueryParams = {
        page: parseInt(req.query.page as string) || 1,
        limit: Math.min(parseInt(req.query.limit as string) || 20, 100),
        sort: (req.query.sort as string) || '-updatedAt',
        search: req.query.search as string,
        riskLevel: req.query.riskLevel as 'Low' | 'Medium' | 'High',
        owner: req.query.owner as string,
      };

      const result = await riskService.getAllRisks(user._id, user.role, query);

      // Set pagination headers
      res.set('X-Total-Count', result.pagination.total.toString());
      res.set('X-Total-Pages', result.pagination.totalPages.toString());

      res.json({
        success: true,
        data: result.risks,
        pagination: result.pagination,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/risks/:id
   * Get single risk by ID
   */
  async getRiskById(req: Request, res: Response, next: NextFunction) {
    try {
      const risk = await riskService.getRiskById(req.params.id);

      if (!risk) {
        return next(createError('Risk record not found', 404));
      }

      res.json({
        success: true,
        data: risk.toResponse(),
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/risks
   * Create new risk record
   */
  async createRisk(req: Request, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const clientInfo = getClientInfo(req);

      const risk = await riskService.createRisk(
        user._id,
        req.body,
        clientInfo
      );

      res.status(201).json({
        success: true,
        data: risk.toResponse(),
        message: 'Risk record created successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * PUT /api/risks/:id
   * Update risk record
   */
  async updateRisk(req: Request, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const clientInfo = getClientInfo(req);

      const risk = await riskService.updateRisk(
        req.params.id,
        user._id,
        req.body,
        clientInfo
      );

      if (!risk) {
        return next(createError('Risk record not found', 404));
      }

      res.json({
        success: true,
        data: risk.toResponse(),
        message: 'Risk record updated successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * DELETE /api/risks/:id
   * Delete risk record
   */
  async deleteRisk(req: Request, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const clientInfo = getClientInfo(req);

      const deleted = await riskService.deleteRisk(
        req.params.id,
        user._id,
        clientInfo
      );

      if (!deleted) {
        return next(createError('Risk record not found', 404));
      }

      res.json({
        success: true,
        message: 'Risk record deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/risks/import
   * Import risk records from data
   */
  async importRisks(req: Request, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const clientInfo = getClientInfo(req);
      const { records } = req.body;

      if (!Array.isArray(records)) {
        return next(createError('Records must be an array', 400));
      }

      const result = await riskService.importRisks(user._id, records, clientInfo);

      res.json({
        success: true,
        data: result,
        message: `Imported ${result.imported} records, ${result.failed} failed`,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * GET /api/risks/export
   * Export risk records
   */
  async exportRisks(req: Request, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const clientInfo = getClientInfo(req);
      const format = req.query.format as string || 'json';

      const risks = await riskService.exportRisks(user._id, user.role, clientInfo);

      if (format === 'csv') {
        // Convert to CSV format
        const csvData = convertToCSV(risks);
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader(
          'Content-Disposition',
          'attachment; filename=risks_export.csv'
        );
        return res.send(csvData);
      }

      res.json({
        success: true,
        data: risks,
      });
    } catch (error) {
      next(error);
    }
  },
};

// Helper function to convert risks to CSV
function convertToCSV(risks: unknown[]): string {
  if (risks.length === 0) return '';

  const flattenedData = (risks as Array<{ riskId: string; owner: string; assets: Array<{ name: string; threats: Array<{ description: string; owner: string; vulnerabilities: string[]; assessment: string; analysis: { assetCriticality: number; likelihood: number; impact: number; riskScore: number; riskLevel: string; existingControls: string }; treatment: { option: string; controlDescription: string; annexAReference: string[] }; review: { assetCriticality: number; postLikelihood: number; postImpact: number; residualRisk: number; postRiskLevel: string } }> }> }>).flatMap((record) =>
    record.assets.flatMap((asset) =>
      asset.threats.map((threat) => ({
        'Risk ID': record.riskId,
        'Asset Name': asset.name,
        'Threat': threat.description,
        'Threat Owner': threat.owner,
        'Vulnerabilities': threat.vulnerabilities.join('; '),
        'Risk Assessment': threat.assessment,
        'Asset Criticality': threat.analysis.assetCriticality,
        'Likelihood': threat.analysis.likelihood,
        'Impact': threat.analysis.impact,
        'Risk Score': threat.analysis.riskScore,
        'Risk Level': threat.analysis.riskLevel,
        'Existing Controls': threat.analysis.existingControls,
        'Treatment Option': threat.treatment.option,
        'Control Description': threat.treatment.controlDescription,
        'Annex A Reference': threat.treatment.annexAReference.join(', '),
        'Post Criticality': threat.review.assetCriticality,
        'Post Likelihood': threat.review.postLikelihood,
        'Post Impact': threat.review.postImpact,
        'Residual Risk': threat.review.residualRisk,
        'Post Risk Level': threat.review.postRiskLevel,
        'General Owner': record.owner,
      }))
    )
  );

  if (flattenedData.length === 0) return '';

  const headers = Object.keys(flattenedData[0]);
  const csvRows = [
    headers.join(','),
    ...flattenedData.map((row) =>
      headers
        .map((header) =>
          JSON.stringify((row as Record<string, unknown>)[header] || '')
        )
        .join(',')
    ),
  ];

  return csvRows.join('\n');
}
