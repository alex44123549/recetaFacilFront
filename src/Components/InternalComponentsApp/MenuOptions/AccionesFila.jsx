// Botones Ver y Borrar de una fila o tarjeta, iguales en Recetas y Colecciones.
import { IconButton, Stack, Tooltip } from '@mui/material';
import RemoveRedEyeIcon from '@mui/icons-material/RemoveRedEye';
import DeleteIcon from '@mui/icons-material/Delete';

const AccionesFila = ({ onVer, onBorrar, que }) => (
    <Stack direction="row" spacing={0.5} alignItems="center" sx={{ height: '100%' }}>
        <Tooltip title={`Ver ${que}`}>
            <IconButton size="small" color="primary" onClick={onVer} aria-label={`Ver ${que}`}>
                <RemoveRedEyeIcon fontSize="small" />
            </IconButton>
        </Tooltip>
        <Tooltip title={`Borrar ${que}`}>
            <IconButton size="small" color="error" onClick={onBorrar} aria-label={`Borrar ${que}`}>
                <DeleteIcon fontSize="small" />
            </IconButton>
        </Tooltip>
    </Stack>
);

export default AccionesFila;
