import { useState } from "react";
import { LuEye, LuEyeOff } from "react-icons/lu";
import { LuCircleCheck, LuClock, LuFlame, LuLayers, LuReceiptText, LuUsers, LuWallet } from "react-icons/lu";
import AdminSection from "../layout/AdminSection";
import { formatMoney } from "../data/orderDisplay";

export default function Accounting({ clients = [] }) {
  const [preference, setPreference] = useState(() => { try { return { hidden: localStorage.getItem("blacknavidad-accounting-hidden") === "true", storageError: false }; } catch { return { hidden: false, storageError: true }; } });
  const { hidden: valuesHidden, storageError } = preference;
  function toggleValuesHidden() { const hidden = !valuesHidden; try { localStorage.setItem("blacknavidad-accounting-hidden", String(hidden)); setPreference({ hidden, storageError: false }); } catch { setPreference({ hidden, storageError: true }); } }
  const summary = { total: 0, cash: 0, pending: 0, sources: 0, espera: 0, listo: 0, entregado: 0 };
  for (const client of clients) {
    summary.total += Number(client.total || 0);
    summary.cash += Number(client.adelanto || 0);
    summary.pending += Number(client.debe || 0);
    summary.sources += Number(client.fuentes || 0);
    const status = client.estado === "atendido" ? "entregado" : client.estado;
    if (["espera", "listo", "entregado"].includes(status)) summary[status]++;
  }

  const collected = summary.total > 0 ? Math.round((summary.cash / summary.total) * 100) : 0;
  const metrics = [
    ["Total de pedidos", formatMoney(summary.total), LuReceiptText],
    ["En caja", formatMoney(summary.cash), LuWallet],
    ["Por cobrar", formatMoney(summary.pending), LuClock],
    ["Total de Fuentes", summary.sources, LuLayers],
    ["Clientes Registrados", clients.length, LuUsers],
  ];
  const statuses = [
    ["En espera", summary.espera, LuClock],
    ["Listo", summary.listo, LuFlame],
    ["Entregado", summary.entregado, LuCircleCheck],
  ];

  return (
    <AdminSection title={<>Contabilidad <button type="button" aria-label={valuesHidden ? "Mostrar valores" : "Ocultar valores"} aria-pressed={valuesHidden} title={valuesHidden ? "Mostrar valores" : "Ocultar valores"} onClick={toggleValuesHidden} style={{ marginLeft: 8, padding: 4, border: 0, background: "transparent", color: "inherit", cursor: "pointer", display: "inline-flex", verticalAlign: "middle" }}>{valuesHidden ? <LuEyeOff size={16} /> : <LuEye size={16} />}</button></>}>
      {storageError && <p role="alert" style={{ color: "#b45309" }}>No se pudo acceder al almacenamiento. La preferencia podría no conservarse al recargar.</p>}
      <dl className="admin-metrics">
        {metrics.map(([label, value, Icon]) => (
          <div className="admin-metric" key={label}>
            <dt><Icon aria-hidden="true" /> {label}</dt>
            <dd>{valuesHidden ? "••••" : value}</dd>
          </div>
        ))}
      </dl>
      <div className="admin-accounting-details">
        <section className="admin-page-body">
          <h2 className="admin-section-heading">Estado de cobro</h2>
          <div className="admin-collection-caption">
            <span>Cobrado</span><strong>{valuesHidden ? "••••" : collected + "%"}</strong>
          </div>
          <progress className="admin-collection-progress" aria-label="Porcentaje cobrado"
            style={{ visibility: valuesHidden ? "hidden" : "visible" }} value={Math.min(100, Math.max(0, collected))} max={100} />
        </section>
        <section className="admin-page-body">
          <h2 className="admin-section-heading">Pedidos por estado</h2>
          <dl className="admin-accounting-statuses">
            {statuses.map(([label, count, Icon]) => (
              <div key={label}><dt><Icon aria-hidden="true" /> {label}</dt><dd>{valuesHidden ? "••••" : count}</dd></div>
            ))}
          </dl>
        </section>
      </div>
    </AdminSection>
  );
}
