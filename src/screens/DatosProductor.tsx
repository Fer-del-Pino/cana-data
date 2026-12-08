import React, { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  BarChart3,
  Calendar,
  DollarSign,
  Leaf,
  Sprout,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useProductor } from '../contexts/ProductorContext';
import { useEconomiaHabilitada } from '../hooks/useEconomia';
import { datosProductorService, KpiProductor } from '../services/datosProductorService';
import { establecimientoService } from '../services/establecimientoService';
import { Establecimiento } from '../types';
import { Download } from 'lucide-react';
import { rutas } from '../lib/rutas';
import { mensajeError, mensajes } from '../lib/mensajes';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ErrorAviso } from '../components/ErrorAviso';

const CHART_COLORS = ['#CFCB35', '#8FB59A', '#ADB12A', '#728469', '#E7E4C4', '#314A3B'];

const ChartTooltip = ({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { value: number; name: string }[];
  label?: string;
}) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-gray-700 bg-gray-900 px-3 py-2 text-sm shadow-xl">
      {label && <p className="mb-1 text-gray-400">{label}</p>}
      {payload.map((p) => (
        <p key={p.name} className="font-mono text-white">
          {p.name}: {typeof p.value === 'number' ? p.value.toFixed(2) : p.value}
        </p>
      ))}
    </div>
  );
};

export const DatosProductor: React.FC = () => {
  const { user } = useAuth();
  const { prodId, productor, loading: loadingProductor } = useProductor();
  const economiaOn = useEconomiaHabilitada();
  const [kpi, setKpi] = useState<KpiProductor | null>(null);
  const [establecimientos, setEstablecimientos] = useState<Establecimiento[]>([]);
  const [estId, setEstId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reintento, setReintento] = useState(0);

  useEffect(() => {
    const load = async () => {
      if (!user || !prodId) return;
      try {
        setLoading(true);
        setError(null);
        const [data, ests] = await Promise.all([
          datosProductorService.getResumen(user.uid, prodId, estId || undefined),
          establecimientoService.getEstablecimientos(user.uid, prodId),
        ]);
        setKpi(data);
        setEstablecimientos(ests);
      } catch (err) {
        setError(mensajeError(err, mensajes.generico.errorCargar));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user, prodId, estId, reintento]);

  const exportarCsv = () => {
    if (!kpi) return;
    const lineas = [
      ['Concepto', 'Valor'],
      ['Superficie ha', kpi.superficieTotalHa.toFixed(2)],
      ['Cañaverales', String(kpi.cañaverales)],
      ['Zafras abiertas', String(kpi.zafrasAbiertas)],
      ['Zafras cerradas', String(kpi.zafrasCerradas)],
      ['Costo tareas USD', kpi.costoTareasUsd.toFixed(2)],
      ...kpi.tareasPorEstado.map((t) => [`Tareas ${t.label}`, String(t.cantidad)]),
      ...kpi.costosPorCategoria.map((c) => [`Costo ${c.label}`, c.total.toFixed(2)]),
    ];
    const csv = lineas.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cana-data-datos-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  if (loadingProductor) return <LoadingSpinner className="py-20" />;
  if (!prodId) return <Navigate to={rutas.productores()} replace />;

  return (
    <div className="animate-fade-in">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-bold text-white">
            <BarChart3 className="h-7 w-7 text-accent" />
            Panel de datos
          </h1>
          <p className="mt-1 text-gray-400">
            {productor?.nombre ?? 'Empresa'} · Datos de la empresa
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={estId}
            onChange={(e) => setEstId(e.target.value)}
            className="rounded-lg border border-gray-850 bg-surface px-3 py-2 text-sm text-white"
          >
            <option value="">Todos los establecimientos</option>
            {establecimientos.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nombre}
              </option>
            ))}
          </select>
          <button type="button" onClick={exportarCsv} disabled={!kpi} className="btn-secondary flex items-center gap-2 text-sm">
            <Download className="h-4 w-4" />
            Exportar CSV
          </button>
          <Link to={rutas.tareasCentro(prodId)} className="btn-secondary text-sm">
            Ir a tareas
          </Link>
        </div>
      </div>

      {error && (
        <div className="mb-4">
          <ErrorAviso mensaje={error} onRetry={() => setReintento((n) => n + 1)} />
        </div>
      )}

      {loading ? (
        <LoadingSpinner className="py-20" />
      ) : kpi ? (
        <>
          <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-xl border border-gray-850 bg-gradient-to-br from-primary/30 to-surface p-5">
              <Leaf className="mb-2 h-6 w-6 text-accent" />
              <p className="font-mono text-2xl font-bold text-white">
                {kpi.superficieTotalHa.toFixed(0)}
              </p>
              <p className="text-xs text-gray-400">ha plantadas</p>
            </div>
            <div className="rounded-xl border border-gray-850 bg-surface p-5">
              <Sprout className="mb-2 h-6 w-6 text-success" />
              <p className="font-mono text-2xl font-bold text-white">{kpi.cañaverales}</p>
              <p className="text-xs text-gray-400">cañaverales</p>
            </div>
            <div className="rounded-xl border border-gray-850 bg-surface p-5">
              <Calendar className="mb-2 h-6 w-6 text-accent" />
              <p className="font-mono text-2xl font-bold text-white">{kpi.zafrasAbiertas}</p>
              <p className="text-xs text-gray-400">zafras abiertas</p>
            </div>
            <div className="rounded-xl border border-gray-850 bg-surface p-5">
              <Calendar className="mb-2 h-6 w-6 text-gray-500" />
              <p className="font-mono text-2xl font-bold text-white">{kpi.zafrasCerradas}</p>
              <p className="text-xs text-gray-400">zafras cerradas</p>
            </div>
            {economiaOn && (
              <div className="rounded-xl border border-gray-850 bg-surface p-5">
                <DollarSign className="mb-2 h-6 w-6 text-accent" />
                <p className="font-mono text-2xl font-bold text-accent">
                  {(kpi.costoTareasUsd / 1000).toFixed(1)}k
                </p>
                <p className="text-xs text-gray-400">USD tareas</p>
              </div>
            )}
            <div className="rounded-xl border border-gray-850 bg-surface p-5">
              <TrendingUp className="mb-2 h-6 w-6 text-success" />
              <p className="font-mono text-2xl font-bold text-white">
                {kpi.tareasPorEstado.reduce((s, t) => s + t.cantidad, 0)}
              </p>
              <p className="text-xs text-gray-400">tareas zafra</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-gray-850 bg-surface p-6">
              <h2 className="mb-4 text-lg font-semibold text-white">Tareas por estado</h2>
              {kpi.tareasPorEstado.every((t) => t.cantidad === 0) ? (
                <p className="py-8 text-center text-sm text-gray-500">Sin tareas cargadas</p>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie
                      data={kpi.tareasPorEstado.filter((t) => t.cantidad > 0)}
                      dataKey="cantidad"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={90}
                      paddingAngle={3}
                    >
                      {kpi.tareasPorEstado.map((_, i) => (
                        <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            {economiaOn && (
              <div className="rounded-xl border border-gray-850 bg-surface p-6">
                <h2 className="mb-4 text-lg font-semibold text-white">Costos por categoría (USD)</h2>
                {kpi.costosPorCategoria.length === 0 ? (
                  <p className="py-8 text-center text-sm text-gray-500">Sin costos registrados</p>
                ) : (
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={kpi.costosPorCategoria} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="#314A3B" />
                      <XAxis type="number" stroke="#A3B5A6" fontSize={11} />
                      <YAxis
                        type="category"
                        dataKey="label"
                        stroke="#A3B5A6"
                        fontSize={11}
                        width={90}
                      />
                      <Tooltip content={<ChartTooltip />} />
                      <Bar dataKey="total" name="USD" fill="#CFCB35" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            )}

            <div className="rounded-xl border border-gray-850 bg-surface p-6">
              <h2 className="mb-4 text-lg font-semibold text-white">
                Superficie por establecimiento (ha)
              </h2>
              {kpi.superficiePorEstablecimiento.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-500">Sin establecimientos</p>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={kpi.superficiePorEstablecimiento}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#314A3B" />
                    <XAxis dataKey="nombre" stroke="#A3B5A6" fontSize={11} />
                    <YAxis stroke="#A3B5A6" fontSize={11} />
                    <Tooltip content={<ChartTooltip />} />
                    <Bar dataKey="ha" name="ha" fill="#8FB59A" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            {economiaOn && (
            <div className="rounded-xl border border-gray-850 bg-surface p-6">
              <h2 className="mb-4 text-lg font-semibold text-white">
                Margen neto / ha (zafras cerradas)
              </h2>
              {kpi.margenPorZafra.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-500">
                  Cerrá zafras con rendimiento para ver márgenes
                </p>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={kpi.margenPorZafra}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#314A3B" />
                    <XAxis
                      dataKey="periodo"
                      stroke="#A3B5A6"
                      fontSize={11}
                      tickFormatter={(v) => `${v}`}
                    />
                    <YAxis stroke="#A3B5A6" fontSize={11} />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const d = payload[0].payload as KpiProductor['margenPorZafra'][0];
                        return (
                          <div className="rounded-lg border border-gray-700 bg-gray-900 px-3 py-2 text-sm">
                            <p className="text-gray-400">
                              {d.periodo} · {d.cañaveral}
                            </p>
                            <p className="font-mono text-accent">
                              USD {d.margenHa.toFixed(2)} / ha
                            </p>
                          </div>
                        );
                      }}
                    />
                    <Bar dataKey="margenHa" name="USD/ha" fill="#ADB12A" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
};