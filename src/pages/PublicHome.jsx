import { useCallback, useEffect, useRef, useState } from "react";

import { LuCircleCheck, LuClock3, LuCookingPot, LuHash, LuLoaderCircle, LuPackageCheck, LuSearch, LuX } from "react-icons/lu";

import { getClientByCode } from "../supabase/clients";
import PublicClientModal from "../components/PublicClientModal";
import { isOrderNumber, normalizeOrderNumber } from "../data/orderLink";

const stages = [
  { key: "waiting", icon: LuClock3, label: "En espera", description: "Aún no está listo para recoger." },
  { key: "ready", icon: LuCircleCheck, label: "Listo", description: "Ya puedes recoger tus fuentes." },
  { key: "delivered", icon: LuPackageCheck, label: "Entregado", description: "El pedido ya fue retirado." },
];

function PublicOrderErrorModal({ message, onClose }) {
  const dialogRef = useRef(null);
  const title = message.startsWith("No encontramos")
    ? "Pedido no encontrado"
    : message.startsWith("Ingresa")
      ? "Número de pedido inválido"
      : "No se pudo consultar el pedido";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="admin-dialog public-order-error-dialog"
      aria-labelledby="public-order-error-title"
      aria-describedby="public-order-error-message"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === dialogRef.current) onClose(); }}
    >
      <button type="button" className="admin-icon-button public-order-error-close" aria-label="Cerrar aviso" onClick={onClose}>
        <LuX aria-hidden="true" />
      </button>
      <div className="public-order-error-symbol" aria-hidden="true"><span>!</span></div>
      <h2 id="public-order-error-title">{title}</h2>
      <p id="public-order-error-message">{message}</p>
      <button type="button" className="admin-button admin-button-primary public-order-error-confirm" onClick={onClose}>
        Entendido
      </button>
    </dialog>
  );
}

export default function PublicHome() {
  const [linkedOrder] = useState(() => new URLSearchParams(window.location.search).get("pedido"));
  const [serviceId, setServiceId] = useState(() => normalizeOrderNumber(linkedOrder));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [client, setClient] = useState(null);
  const [openModal, setOpenModal] = useState(false);
  const pending = useRef(false);

  const lookupOrder = useCallback(async (value, signal) => {
    if (pending.current || signal?.aborted) return;
    const code = normalizeOrderNumber(value);

    if (!isOrderNumber(code)) {
      setError("Ingresa un número de pedido como C-8.");
      return;
    }

    pending.current = true;
    setLoading(true);
    setError("");

    try {
      const result = await getClientByCode(code, signal);
      if (signal?.aborted) return;

      if (!result) {
        setClient(null);
        setOpenModal(false);
        setError(`No encontramos el pedido ${code}.`);
        return;
      }

      setClient(result);
      setOpenModal(true);
    } catch {
      if (!signal?.aborted) {
        setError("No pudimos consultar el pedido. Revisa tu conexión e inténtalo de nuevo.");
      }
    } finally {
      pending.current = false;
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (linkedOrder === null) return;
    const controller = new AbortController();
    // Defer until after effect setup so Strict Mode can cancel its initial pass.
    queueMicrotask(() => { void lookupOrder(linkedOrder, controller.signal); });
    return () => controller.abort();
  }, [linkedOrder, lookupOrder]);

  const handleSubmit = (e) => {
    e.preventDefault();
    void lookupOrder(serviceId);
  };

  const closeModal = () => {
    setOpenModal(false);
  };

  return (
    <main className="public-order-page" aria-labelledby="public-order-heading">
      <div className="public-order-snow" aria-hidden="true" />
      <div className="public-order-stars" aria-hidden="true" />
      <header className="public-order-heading">
        <div className="public-order-brand"><LuCookingPot aria-hidden="true" /> Inv. Salas <span>Servicio de asados 2026</span></div>
        <h1 id="public-order-heading">Consulta tus fuentes</h1>
        <p>Revisa si tus fuentes ya están listas para recoger.</p>
      </header>

      <section className="public-order-panel" aria-label="Consultar por número de pedido">
        <form className="public-order-form" onSubmit={handleSubmit}>
          <label htmlFor="service-code">Número de pedido</label>
          <p id="public-order-help">Escribe el número que aparece en el ticket que te entregamos en la tienda.</p>
          <div className="public-order-controls">
            <div className="public-code-field">
              <LuHash aria-hidden="true" />
              <input id="service-code" type="text" disabled={loading}
                value={serviceId} onChange={(event) => {
                  setServiceId(event.target.value);
                  if (error) setError("");
                }}
                placeholder="Ingrese tu numero de pedido" autoCapitalize="characters" autoComplete="off" spellCheck={false}
                aria-describedby="public-order-help" />
            </div>
            <button type="submit" className="admin-button admin-button-primary public-order-submit" disabled={loading}>
              {loading ? <LuLoaderCircle className="public-order-spinner" aria-hidden="true" /> : <LuSearch aria-hidden="true" />}
              {loading ? "Consultando..." : "Consultar estado"}
            </button>
          </div>
        </form>

        <ol className="public-order-states" aria-label="Estados del pedido">
          {stages.map(({ key, icon: Icon, label, description }) => (
            <li key={key} data-stage={key}>
              <span className="public-order-state-icon"><Icon aria-hidden="true" /></span>
              <div><strong>{label}</strong><p>{description}</p></div>
            </li>
          ))}
        </ol>

        <figure className="public-order-example">
          <figcaption>Ubica el número en tu Ticket</figcaption>
          <div className="public-example-ticket">
  <img src={`${import.meta.env.BASE_URL}nota-venta-ejemplo.png`} width="422" height="547"
    alt="Ticket de ejemplo. El número de pedido C-5 aparece debajo de la dirección web." />
</div>
        </figure>
      </section>


      {openModal && client && <PublicClientModal client={client} onClose={closeModal} />}
      {error && <PublicOrderErrorModal message={error} onClose={() => setError("")} />}
    </main>
  );
}
