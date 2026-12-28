/* Reconhece o documento de homebrew que fica ao lado da ficha e diz como abrir:
   PDF (pdf.js), Google Drive, Google Docs/Sheets/Slides (visualização incorporada), .docx (mammoth), texto. */
export type TipoDoc = 'pdf' | 'drive' | 'gdoc' | 'docx' | 'texto' | 'link';
export interface Fonte { tipo: TipoDoc; url: string; incorporar?: string; motivo?: string }

const ID_DRIVE = /(?:\/file\/d\/|[?&]id=)([\w-]{10,})/;
export function reconhecerLink(bruto: string): Fonte | null {
  let u: URL;
  try { u = new URL(bruto.trim()); } catch { return null; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  const h = u.hostname.replace(/^www\./, '');
  if (h === 'docs.google.com') {
    const m = u.pathname.match(/^\/(document|spreadsheets|presentation)\/d\/([\w-]{10,})/);
    if (m) return { tipo: 'gdoc', url: u.href, incorporar: `https://docs.google.com/${m[1]}/d/${m[2]}/preview` };
    const pub = u.pathname.match(/^\/(document|spreadsheets|presentation)\/d\/e\/([\w-]{10,})/);
    if (pub) return { tipo: 'gdoc', url: u.href, incorporar: `https://docs.google.com/${pub[1]}/d/e/${pub[2]}/pub?embedded=true` };
  }
  if (h === 'drive.google.com') {
    const id = u.href.match(ID_DRIVE)?.[1];
    if (id) return { tipo: 'drive', url: u.href, incorporar: `https://drive.google.com/file/d/${id}/preview` };
    if (u.pathname.startsWith('/drive/folders/')) return { tipo: 'link', url: u.href, motivo: 'Pastas do Drive não abrem aqui: compartilhe o arquivo do PDF ou do documento.' };
  }
  if (/\.pdf$/i.test(u.pathname)) return { tipo: 'pdf', url: u.href };
  if (/\.docx$/i.test(u.pathname)) return { tipo: 'docx', url: u.href };
  if (/\.(md|txt)$/i.test(u.pathname)) return { tipo: 'texto', url: u.href };
  return { tipo: 'link', url: u.href, motivo: 'Este endereço não é um PDF, Drive ou Docs: ele abre numa aba nova.' };
}
export function tipoDoArquivo(nome: string, mime = ''): TipoDoc | null {
  if (mime === 'application/pdf' || /\.pdf$/i.test(nome)) return 'pdf';
  if (/\.docx$/i.test(nome)) return 'docx';
  if (/\.(md|txt)$/i.test(nome) || mime.startsWith('text/')) return 'texto';
  return null;
}
