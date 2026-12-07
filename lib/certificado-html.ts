import type { Certificado } from "./types";

function escapar(texto: string | number): string {
  return String(texto)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Certificado provisório (HTML para imprimir) quando o sindicato ainda não
 * anexou o PDF oficial do SENAR.
 */
export function gerarCertificadoHTML(cert: Certificado): string {
  const data = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo" }).format(new Date(cert.emitidoEm));
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<title>Certificado - ${escapar(cert.alunoNome)}</title>
<style>
  @page { size: A4 landscape; margin: 0; }
  body { margin:0; font-family: Arial, Helvetica, sans-serif; color:#10231a; }
  .cert { width: 297mm; height: 200mm; box-sizing: border-box; padding: 24mm 28mm; position: relative; background:#ffffff; border: 12px solid #0b5d30; }
  .faixa { position:absolute; left:0; right:0; bottom:0; height: 10mm; background:#f2b300; }
  .kick { letter-spacing:.2em; text-transform:uppercase; font-size:12px; color:#0b5d30; font-weight:700; }
  h1 { font-size:40px; margin:14px 0 4px; }
  .nome { font-size:32px; margin:22px 0 6px; color:#0b5d30; font-weight:700; }
  .texto { color:#3c4b43; font-size:16px; line-height:1.6; max-width:200mm; }
  .linha { display:flex; justify-content:space-between; margin-top:36px; font-size:13px; }
  .codigo { font-family: monospace; color:#0b5d30; font-weight:700; }
  .aviso { margin-top:18px; font-size:11px; color:#6b7a72; }
</style></head>
<body><div class="cert">
  <p class="kick">SENAR-SP · Sindicato Rural de São José dos Campos</p>
  <h1>Certificado de conclusão</h1>
  <p class="texto">Certificamos que</p>
  <p class="nome">${escapar(cert.alunoNome)}</p>
  <p class="texto">concluiu o curso <strong>${escapar(cert.cursoNome)}</strong>, com carga horária de
  ${escapar(cert.cargaHoraria)} horas, promovido pelo SENAR-SP e mobilizado pelo Sindicato Rural de São José dos Campos.</p>
  <div class="linha">
    <span>Emitido em ${escapar(data)}</span>
    <span>Código: <span class="codigo">${escapar(cert.codigo)}</span></span>
  </div>
  <p class="aviso">Documento provisório gerado pelo portal do sindicato. O certificado oficial é emitido pelo SENAR-SP.</p>
  <div class="faixa"></div>
</div></body></html>`;
}
