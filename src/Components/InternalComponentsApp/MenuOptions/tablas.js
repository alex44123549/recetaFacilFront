// Lo que comparten las vistas de Recetas y Colecciones: fecha legible y tabla en español.
import { esES } from '@mui/x-data-grid/locales';

const formatoFecha = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' });

// "2026-11-26 14:32:53" (MySQL) → "26 nov 2026, 2:32 p. m.". Si no se puede leer, se deja como vino.
export const formatearFecha = (valor) => {
    if (!valor) return 'Sin fecha';
    const fecha = new Date(String(valor).replace(' ', 'T'));
    return Number.isNaN(fecha.getTime()) ? String(valor) : formatoFecha.format(fecha);
};

const formatoDia = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium' });

// Solo el día ("26 nov 2026"), para espacios cortos como el pie de una tarjeta.
export const formatearDia = (valor) => {
    if (!valor) return 'Sin fecha';
    const fecha = new Date(String(valor).replace(' ', 'T'));
    return Number.isNaN(fecha.getTime()) ? String(valor) : formatoDia.format(fecha);
};

export const textosTabla = (sinFilas) => ({
    ...esES.components.MuiDataGrid.defaultProps.localeText,
    noRowsLabel: sinFilas,
    paginationDisplayedRows: ({ from, to, count }) => `${from}–${to} de ${count}`,
});

export const estiloTabla = {
    border: 0,
    '& .MuiDataGrid-columnHeaderTitle': { fontWeight: 700 },
    '& .MuiDataGrid-columnHeaders': { bgcolor: 'action.hover' },
    '& .MuiDataGrid-cell:focus, & .MuiDataGrid-cell:focus-within': { outline: 'none' },
};

// Ingredientes e instrucciones llegan como JSON en texto, arreglo u objeto; siempre devuelve textos.
const leerLista = (raw) => {
    if (Array.isArray(raw)) return raw;
    if (raw && typeof raw === 'object') return Object.values(raw);
    if (typeof raw !== 'string') return [];

    const text = raw.trim();
    if (!text || text.toLowerCase() === 'undefined' || text.toLowerCase() === 'null') return [];

    try {
        const parsed = JSON.parse(text);
        if (typeof parsed === 'string' && parsed === text) return [text];
        return leerLista(parsed);
    } catch {
        return text.split(/\r?\n/).map((value) => value.trim()).filter(Boolean);
    }
};

const textoDe = (item) => {
    if (typeof item === 'string' || typeof item === 'number') return String(item).trim();
    if (!item || typeof item !== 'object') return '';
    return String(item.text ?? item.instruction ?? item.instruccion ?? item.name ?? item.nombre ?? '').trim();
};

export const listaDeTextos = (raw) => leerLista(raw).map(textoDe).filter(Boolean);

export const plural = (cantidad, singular, varios) => `${cantidad} ${Number(cantidad) === 1 ? singular : varios}`;

// En pantallas angostas la tabla no cabe: se abre en tarjetas.
export const vistaInicial = () =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 600px)').matches ? 'cards' : 'table';
