import { describe, it, expect } from 'vitest';
import { loadServiceCatalog, resolveIcon } from './services';

describe('loadServiceCatalog', () => {
  it('retorna un Map con 34 entradas', async () => {
    const catalog = await loadServiceCatalog();
    expect(catalog.size).toBe(34);
  });

  it('cada entrada tiene id, name, category', async () => {
    const catalog = await loadServiceCatalog();
    for (const [id, service] of catalog) {
      expect(service.id).toBe(id);
      expect(typeof service.name).toBe('string');
      expect(typeof service.category).toBe('string');
    }
  });

  it('contiene lambda en el catálogo', async () => {
    const catalog = await loadServiceCatalog();
    expect(catalog.has('lambda')).toBe(true);
  });
});

describe('resolveIcon', () => {
  it('retorna la URL del SVG para lambda', () => {
    const url = resolveIcon('lambda');
    expect(url).toBe('/icons/aws/lambda.svg');
  });

  it('retorna una URL para un serviceId inexistente', () => {
    const url = resolveIcon('servicio-inexistente');
    expect(url).toBe('/icons/aws/servicio-inexistente.svg');
  });

  it('la URL comienza con /icons/aws/', () => {
    expect(resolveIcon('s3')).toMatch(/^\/icons\/aws\/.+\.svg$/);
  });
});
