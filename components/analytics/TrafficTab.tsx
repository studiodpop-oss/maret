'use client'

import { fmt, fmtCompact } from '@/lib/utils'
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart,
  PieChart, Pie, Cell, 
  BarChart, Bar, Legend
} from 'recharts'
import DuoIcon from '@/components/ui/DuoIcon'

const COLORS = ['#3D1F0D', '#C4622A', '#22C55E', '#3B82F6', '#A855F7', '#EC4899', '#EAB308']

export default function TrafficTab({ sources, daily }: { sources: any[]; daily: any[] }) {
  const fs = { fontFamily: "'Plus Jakarta Sans', sans-serif" }

  const totalVisits = daily.reduce((acc, curr) => acc + Number(curr.total_views), 0)
  const uniqueVisitors = daily.reduce((acc, curr) => acc + Number(curr.unique_visitors), 0)
  
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Overview Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
        <div style={{ background: '#fff', padding: 24, borderRadius: 24, border: '1px solid #EDECEA' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <div style={{ padding: 8, background: '#F3F2EF', borderRadius: 10 }}>
              <DuoIcon name="ChartBar" size={20} color="#3D1F0D" />
            </div>
            <p style={{ fontSize: 13, color: '#6B6860', fontWeight: 600, ...fs }}>Total Kunjungan</p>
          </div>
          <p style={{ fontSize: 32, fontWeight: 800, color: '#3D1F0D', ...fs }}>{fmtCompact(totalVisits)}</p>
        </div>
        <div style={{ background: '#fff', padding: 24, borderRadius: 24, border: '1px solid #EDECEA' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <div style={{ padding: 8, background: '#F3F2EF', borderRadius: 10 }}>
              <DuoIcon name="Users" size={20} color="#3D1F0D" />
            </div>
            <p style={{ fontSize: 13, color: '#6B6860', fontWeight: 600, ...fs }}>Pengunjung Unik</p>
          </div>
          <p style={{ fontSize: 32, fontWeight: 800, color: '#3D1F0D', ...fs }}>{fmtCompact(uniqueVisitors)}</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 24 }}>
        {/* Source Breakdown */}
        <div style={{ background: '#fff', padding: 24, borderRadius: 24, border: '1px solid #EDECEA' }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 24, color: '#3D1F0D', ...fs }}>Sumber Kunjungan</h3>
          <div style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={sources}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="visit_count"
                  nameKey="source"
                >
                  {sources.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', ...fs }}
                />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: 20, ...fs }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Traffic Trend */}
        <div style={{ background: '#fff', padding: 24, borderRadius: 24, border: '1px solid #EDECEA' }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 24, color: '#3D1F0D', ...fs }}>Tren Kunjungan</h3>
          <div style={{ height: 300 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={daily}>
                <defs>
                  <linearGradient id="colorVisits" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3D1F0D" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#3D1F0D" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E8E2D8" />
                <XAxis 
                  dataKey="visit_date" 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: '#8A7060', ...fs }}
                  dy={10}
                />
                <YAxis 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: '#8A7060', ...fs }}
                />
                <Tooltip 
                  contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', ...fs }}
                />
                <Area 
                  type="monotone" 
                  dataKey="total_views" 
                  stroke="#3D1F0D" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorVisits)" 
                  name="Total View"
                />
                <Area 
                  type="monotone" 
                  dataKey="unique_visitors" 
                  stroke="#C4622A" 
                  strokeWidth={2}
                  fillOpacity={0} 
                  name="Unik"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      
      {/* Sources Table */}
      <div style={{ background: '#fff', padding: 24, borderRadius: 24, border: '1px solid #EDECEA' }}>
        <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20, color: '#3D1F0D', ...fs }}>Detail Sumber</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #F3F2EF' }}>
              <th style={{ textAlign: 'left', padding: '12px 0', color: '#6B6860', fontSize: 13, fontWeight: 600, ...fs }}>Sumber</th>
              <th style={{ textAlign: 'right', padding: '12px 0', color: '#6B6860', fontSize: 13, fontWeight: 600, ...fs }}>Kunjungan</th>
              <th style={{ textAlign: 'right', padding: '12px 0', color: '#6B6860', fontSize: 13, fontWeight: 600, ...fs }}>Presentase</th>
            </tr>
          </thead>
          <tbody>
            {sources.length > 0 ? sources.map((s, idx) => (
               <tr key={idx} style={{ borderBottom: idx === sources.length -1 ? 'none' : '1px solid #F3F2EF' }}>
                 <td style={{ padding: '16px 0', fontSize: 14, fontWeight: 600, color: '#3D1F0D', ...fs, textTransform: 'capitalize' }}>{s.source}</td>
                 <td style={{ padding: '16px 0', textAlign: 'right', fontSize: 14, color: '#3D1F0D', ...fs }}>{s.visit_count}</td>
                 <td style={{ padding: '16px 0', textAlign: 'right', fontSize: 14, color: '#C4622A', fontWeight: 600, ...fs }}>
                   {((Number(s.visit_count) / totalVisits) * 100).toFixed(1)}%
                 </td>
               </tr>
            )) : (
              <tr>
                <td colSpan={3} style={{ padding: '32px 0', textAlign: 'center', color: '#8A7060', ...fs }}>Belum ada data traffic</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
