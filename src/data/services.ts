// src/data/services.ts
import { z } from 'zod';
import type { Service } from '../../shared/level-spec';
import { ServiceSchema } from '../../shared/level-spec';
import servicesJson from '../../content/services.json';

let catalog: Map<string, Service> | null = null;

/**
 * Carga y cachea el catálogo de servicios AWS.
 * Valida el JSON con ServiceSchema[]; lanza si la validación falla.
 */
export async function loadServiceCatalog(): Promise<Map<string, Service>> {
  if (catalog !== null) return catalog;
  const parsed = z.array(ServiceSchema).parse(servicesJson);
  catalog = new Map(parsed.map((s) => [s.id, s]));
  return catalog;
}

/**
 * Retorna la URL del ícono SVG para un serviceId.
 * Siempre retorna una URL; si el ícono no existe en /public/icons/aws/,
 * el componente React debe usar el handler onError para renderizar
 * una insignia de color con el nombre del servicio en su lugar.
 * No se hace verificación de existencia en runtime para evitar requests extra.
 */
export function resolveIcon(serviceId: string): string {
  return `/icons/aws/${serviceId}.svg`;
}
