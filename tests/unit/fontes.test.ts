import { describe, it, expect } from 'vitest';
import { reconhecerLink, tipoDoArquivo } from '../../src/documentos/fontes';

describe('documentos de homebrew', () => {
  it('Google Drive vira visualização incorporada', () => {
    expect(reconhecerLink('https://drive.google.com/file/d/1MfEcgkS99v23DgzxgBLwQ8Dd7n6KNk2t/view?usp=drive_link'))
      .toEqual({ tipo: 'drive', url: expect.any(String), incorporar: 'https://drive.google.com/file/d/1MfEcgkS99v23DgzxgBLwQ8Dd7n6KNk2t/preview' });
    expect(reconhecerLink('https://drive.google.com/open?id=1MfEcgkS99v23DgzxgBLwQ8')?.incorporar).toContain('/preview');
  });
  it('Google Docs, Sheets e Slides', () => {
    expect(reconhecerLink('https://docs.google.com/document/d/1OR5ccCXlUpoupd9AqZNWcENUsXL-y99ZQqym-_AYx5Y/edit')?.incorporar)
      .toBe('https://docs.google.com/document/d/1OR5ccCXlUpoupd9AqZNWcENUsXL-y99ZQqym-_AYx5Y/preview');
    expect(reconhecerLink('https://docs.google.com/spreadsheets/d/abcdefghijk123/edit#gid=0')?.tipo).toBe('gdoc');
    expect(reconhecerLink('https://docs.google.com/document/d/e/2PACX-abcdefghijk/pub')?.incorporar).toContain('pub?embedded=true');
  });
  it('PDF, docx e texto por extensão', () => {
    expect(reconhecerLink('https://exemplo.com/regras/hb.pdf')?.tipo).toBe('pdf');
    expect(reconhecerLink('https://exemplo.com/hb.docx')?.tipo).toBe('docx');
    expect(reconhecerLink('https://exemplo.com/hb.md')?.tipo).toBe('texto');
  });
  it('pasta do Drive e site comum explicam o motivo', () => {
    expect(reconhecerLink('https://drive.google.com/drive/folders/abc123defgh')?.motivo).toContain('Pastas');
    expect(reconhecerLink('https://exemplo.com/pagina')?.tipo).toBe('link');
  });
  it('recusa endereço inválido ou javascript:', () => {
    expect(reconhecerLink('nada')).toBeNull(); expect(reconhecerLink('javascript:alert(1)')).toBeNull();
  });
  it('tipo de arquivo enviado', () => {
    expect(tipoDoArquivo('a.PDF')).toBe('pdf'); expect(tipoDoArquivo('a.docx')).toBe('docx'); expect(tipoDoArquivo('a.txt')).toBe('texto'); expect(tipoDoArquivo('a.exe')).toBeNull();
  });
});
