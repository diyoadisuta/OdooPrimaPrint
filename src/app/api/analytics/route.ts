import { NextResponse } from 'next/server';
import { executeKw, searchRead } from '@/lib/odoo';

export async function GET() {
  try {
    const [kpiData, healthTargets] = await Promise.all([
      executeKw<{ records?: Record<string, unknown>[] }>('kpi.design', 'get_dashboard_data', []).catch(() => ({
        records: [],
      })),
      searchRead(
        'prima.health.metric.target',
        [['active', '=', true]],
        ['id', 'metric_code', 'target_value', 'unit', 'notes', 'last_updated'],
        { limit: 50, order: 'id asc' }
      ).catch(() => []),
    ]);

    const records = Array.isArray(kpiData?.records) ? kpiData.records : [];

    // Aggregate KPI Design records by stage & designer
    const stageCounts: Record<string, number> = {};
    const designerCounts: Record<string, number> = {};
    for (const r of records) {
      const stage = String(r.stage || 'Lainnya');
      stageCounts[stage] = (stageCounts[stage] || 0) + 1;
      const designer = String(r.designName || r.design || 'Unassigned');
      designerCounts[designer] = (designerCounts[designer] || 0) + 1;
    }

    return NextResponse.json({
      kpiSummary: {
        totalRecords: records.length,
        byStage: Object.entries(stageCounts).map(([name, count]) => ({ name, count })),
        byDesigner: Object.entries(designerCounts)
          .map(([name, count]) => ({ name, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 10),
        sampleRecords: records.slice(0, 30),
      },
      healthTargets,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal memuat data analitik' },
      { status: 500 }
    );
  }
}
