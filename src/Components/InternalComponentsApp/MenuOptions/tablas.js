// Lo que comparten las vistas de Recetas y Colecciones: fecha legible y tabla en español.
import { esES } from '@mui/x-data-grid/locales';

const formatoFecha = new Intl.DateTimeFormat('es-CO', { dateStyle: 'medium', timeStyle: 'short' });

// "2026-11-26 14:32:53" (MySQL) → "26 nov 2026, 2:32 p. m.". Si no se puede leer, se deja como vino.
export const formatearFecha = (valor) => {
    if (!valor) return 'Sin fecha';
    const fecha = new Date(String(valor).replace(' ', 'T'));
    return Number.isNaN(fecha.getTime()) ? String(valor) : formatoFecha.format(fecha);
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

// En pantallas angostas la tabla no cabe: se abre en tarjetas.
export const vistaInicial = () =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 600px)').matches ? 'cards' : 'table';
