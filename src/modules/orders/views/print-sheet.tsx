import { COMPANY } from '@/config/company';
import { formatDate, formatDateTime, formatTime } from '@/lib/datetime';
import { STATUS_LABELS, type WorkOrder } from '../model/types';

// =====================================================================
// VISTA — réplica imprimible de la hoja física "ORDEN DE TRABAJO AJUSTE" (FPR- Rev. 0).
// Tamaño: media carta horizontal (8.5in × 5.5in). Los estilos están en <PrintStyles/>.
// Para mover o agregar un campo de la hoja edita SOLO este archivo.
// =====================================================================

/** Número mínimo de renglones de refacciones (igual que la hoja física). */
const MIN_PART_ROWS = 5;

/** Un campo "ETIQUETA: valor ______" con línea inferior, como en la hoja física. */
function Line({ label, children, className = '' }: { label: string; children?: React.ReactNode; className?: string }) {
  return (
    <div className={`ps-line ${className}`}>
      <span className="ps-label">{label}</span>
      <span className="ps-value">{children}</span>
    </div>
  );
}

/** Casilla SÍ / NO marcada con una X. */
function Check({ label, on }: { label: string; on: boolean }) {
  return (
    <span className="ps-check">
      {label}
      <span className="ps-box">{on ? '✕' : ''}</span>
    </span>
  );
}

export type CopyKind = 'original' | 'copia';

interface PrintSheetProps {
  order: WorkOrder;
  copy: CopyKind;
  printedBy: string;
  printedAt: Date;
}

/** Una hoja completa. Se renderiza una vez por cada copia que se imprime. */
export function PrintSheet({ order, copy, printedBy, printedAt }: PrintSheetProps) {
  const rows = Math.max(MIN_PART_ROWS, order.parts.length);
  const isClosed = order.status === 'cerrada';

  return (
    <section className="ps-sheet">
      {/* Encabezado */}
      <header className="ps-header">
        <div className="ps-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={COMPANY.logo} alt={COMPANY.name} />
          <span>{COMPANY.plant}</span>
        </div>
        <h1>ORDEN DE TRABAJO AJUSTE</h1>
        <div className="ps-folio">
          <span>FOLIO №</span>
          <strong>{String(order.folio).padStart(4, '0')}</strong>
        </div>
      </header>

      {/* Solicitud */}
      <div className="ps-row">
        <div className="ps-col ps-grow">
          <Line label="NOMBRE DEL SOLICITANTE:">{order.requesterName}</Line>
          <Line label="CÓDIGO DE LA MÁQUINA:">{order.machineCode}</Line>
          <Line label="DESCRIPCIÓN:" className="ps-tall">
            {order.description}
          </Line>
        </div>
        <div className="ps-col ps-side">
          <Line label="FECHA:">{formatDate(order.requestedAt)}</Line>
          <Line label="HORA:">{formatTime(order.requestedAt)}</Line>
          <Line label="PROCESO:">{order.proceso}</Line>
          <Line label="TURNO:">{order.turno}</Line>
          <div className="ps-stop">
            <span className="ps-label">CAUSA PARO</span>
            <Check label="SÍ" on={order.stopCause} />
            <Check label="NO" on={!order.stopCause} />
          </div>
        </div>
      </div>

      {/* Ejecución */}
      <div className="ps-row">
        <div className="ps-col ps-grow">
          <Line label="RESPONSABLE AJUSTE:">{order.responsibleName}</Line>
          <Line label="ACTIVIDADES:" className="ps-tall ps-tall-lg">
            {order.activities}
          </Line>
        </div>
        <div className="ps-col ps-side">
          <Line label="FECHA DE REALIZACIÓN:">{formatDate(order.startedAt)}</Line>
          <Line label="HORA DE INICIO:">{formatTime(order.startedAt)}</Line>
          <Line label="HORA DE TÉRMINO:">{formatTime(order.finishedAt)}</Line>
        </div>
      </div>

      {/* Refacciones */}
      <table className="ps-parts">
        <caption>REFACCIONES UTILIZADAS</caption>
        <thead>
          <tr>
            <th className="ps-qty">CANTIDAD</th>
            <th>DESCRIPCIÓN</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }, (_, i) => (
            <tr key={i}>
              <td className="ps-qty">{order.parts[i]?.qty ?? ''}</td>
              <td>{order.parts[i]?.description ?? ''}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Firmas (electrónicas: nombre + fecha/hora de la firma) */}
      <div className="ps-signs">
        <div className="ps-sign">
          <div className="ps-sign-body">
            {order.signatures.boss && (
              <>
                <strong>{order.signatures.boss.name}</strong>
                <small>{formatDateTime(order.signatures.boss.at)}</small>
              </>
            )}
          </div>
          <span>JEFE INMEDIATO</span>
          <small>Nombre y firma</small>
        </div>
        <div className="ps-sign">
          <div className="ps-sign-body">
            {order.signatures.tech && (
              <>
                <strong>{order.signatures.tech.name}</strong>
                <small>{formatDateTime(order.signatures.tech.at)}</small>
              </>
            )}
          </div>
          <span>PERSONAL DE AJUSTE</span>
          <small>Nombre y firma</small>
        </div>
      </div>

      {/* Pie del formato + datos de control para auditoría */}
      <footer className="ps-footer">
        <span>
          {COMPANY.formCode} {COMPANY.formRevision}
        </span>
        <span className={copy === 'original' ? 'ps-on' : ''}>Original - Ajuste</span>
        <span className={copy === 'copia' ? 'ps-on' : ''}>Copia - Solicitante</span>
      </footer>
      <p className="ps-audit">
        Estatus: {STATUS_LABELS[order.status]}
        {!isClosed && ' — DOCUMENTO NO CERRADO, SIN VALIDEZ DEFINITIVA'} · Impreso por {printedBy} el{' '}
        {formatDateTime(printedAt)} · Versión {order.version}
      </p>
    </section>
  );
}

/**
 * Estilos de la hoja. Se incluyen en la página con <style> para que la vista de impresión sea
 * autocontenida (no depende de Tailwind). `@page` fija el tamaño real del papel: media carta horizontal.
 */
export function PrintStyles() {
  return (
    <style>{`
      @page { size: 8.5in 5.5in; margin: 0; }
      .ps-wrap { background: #e5e7eb; padding: 16px 0; }
      .ps-sheet {
        width: 8.5in; height: 5.5in; margin: 0 auto 16px; padding: 0.25in 0.3in 0.2in;
        background: #fff; color: #000; box-sizing: border-box; position: relative;
        font: 9pt/1.25 Arial, Helvetica, sans-serif; display: flex; flex-direction: column; gap: 5px;
        overflow: hidden; box-shadow: 0 1px 6px rgba(0,0,0,.25);
      }
      .ps-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
      .ps-header h1 { margin: 0; font-size: 13pt; font-weight: 800; letter-spacing: .02em; text-align: center; flex: 1; }
      .ps-brand { display: flex; flex-direction: column; align-items: flex-start; width: 1.6in; }
      .ps-brand img { height: 0.32in; width: auto; }
      .ps-brand span { font-size: 7pt; font-weight: 700; margin-top: 1px; letter-spacing: .15em; }
      .ps-folio { display: flex; align-items: baseline; gap: 6px; width: 1.6in; justify-content: flex-end; }
      .ps-folio span { font-size: 8pt; font-weight: 700; }
      .ps-folio strong { font-size: 15pt; color: #b91c1c; }
      .ps-row { display: flex; gap: 14px; }
      .ps-col { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
      .ps-grow { flex: 1; }
      .ps-side { width: 2.35in; }
      .ps-line { display: flex; align-items: flex-end; gap: 4px; border-bottom: 1px solid #000; min-height: 0.2in; padding-bottom: 1px; }
      .ps-label { font-size: 7pt; font-weight: 700; white-space: nowrap; }
      .ps-value { flex: 1; font-size: 9pt; padding-left: 2px; overflow-wrap: anywhere; white-space: pre-wrap; }
      .ps-tall { min-height: 0.55in; align-items: flex-start; }
      .ps-tall-lg { min-height: 0.85in; }
      .ps-stop { display: flex; align-items: center; gap: 8px; margin-top: 2px; }
      .ps-check { display: inline-flex; align-items: center; gap: 4px; font-size: 7.5pt; font-weight: 700; }
      .ps-box { display: inline-flex; align-items: center; justify-content: center; width: 0.17in; height: 0.17in; border: 1px solid #000; font-size: 8pt; }
      .ps-parts { width: 100%; border-collapse: collapse; margin-top: 2px; }
      .ps-parts caption { text-align: left; font-size: 7pt; font-weight: 800; padding-bottom: 1px; }
      .ps-parts th, .ps-parts td { border: 1px solid #000; padding: 1px 4px; font-size: 8pt; height: 0.17in; }
      .ps-parts th { font-size: 7pt; text-align: left; background: #f3f4f6; }
      .ps-parts .ps-qty { width: 0.9in; text-align: center; }
      .ps-signs { display: flex; justify-content: space-around; gap: 24px; margin-top: auto; }
      .ps-sign { width: 2.8in; text-align: center; display: flex; flex-direction: column; }
      .ps-sign-body { height: 0.42in; border-bottom: 1px solid #000; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; }
      .ps-sign-body strong { font-size: 9pt; }
      .ps-sign span { font-size: 7pt; font-weight: 800; margin-top: 1px; }
      .ps-sign small, .ps-sign-body small { font-size: 6.5pt; color: #333; }
      .ps-footer { display: flex; justify-content: space-between; font-size: 7pt; }
      .ps-footer .ps-on { font-weight: 800; text-decoration: underline; }
      .ps-audit { margin: 0; font-size: 6pt; color: #444; text-align: center; }
      @media print {
        .ps-wrap { background: #fff; padding: 0; }
        .ps-sheet { margin: 0; box-shadow: none; page-break-after: always; break-after: page; }
        .ps-sheet:last-child { page-break-after: auto; break-after: auto; }
        .ps-toolbar { display: none !important; }
        body { background: #fff !important; }
      }
    `}</style>
  );
}
