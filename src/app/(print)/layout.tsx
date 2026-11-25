/** Layout mínimo para vistas de impresión: sin menú ni márgenes (la página dibuja la hoja completa). */
export default function PrintLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
