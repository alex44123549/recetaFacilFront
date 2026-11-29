// Botones Ver y Borrar de una fila o tarjeta, iguales en Recetas y Colecciones.
// `soloQuitar`: la acción saca el elemento de un grupo (p. ej. una receta de una colección) sin borrarlo,
// así que usa otro ícono para que no se confunda con borrar.
import { IconButton, Stack, Tooltip } from '@mui/material';
import RemoveRedEyeIcon from '@mui/icons-material/RemoveRedEye';
import DeleteIcon from '@mui/icons-material/Delete';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';

const AccionesFila = ({ onVer, onBorrar, que, textoBorrar, soloQuitar = false }) => {
    const textoAccion = textoBorrar ?? `Borrar ${que}`;
    return (
        <Stack direction="row" spacing={0.5} alignItems="center" sx={{ height: '100%' }}>
            <Tooltip title={`Ver ${que}`}>
                <IconButton size="small" color="primary" onClick={onVer} aria-label={`Ver ${que}`}>
                    <RemoveRedEyeIcon fontSize="small" />
                </IconButton>
            </Tooltip>
            <Tooltip title={textoAccion}>
                <IconButton
                    size="small"
                    color={soloQuitar ? 'warning' : 'error'}
                    onClick={onBorrar}
                    aria-label={textoAccion}
                >
                    {soloQuitar ? <RemoveCircleOutlineIcon fontSize="small" /> : <DeleteIcon fontSize="small" />}
                </IconButton>
            </Tooltip>
        </Stack>
    );
};

export default AccionesFila;
