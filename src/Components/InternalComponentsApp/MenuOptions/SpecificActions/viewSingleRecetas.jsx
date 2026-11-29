import { useEffect, useMemo, useState } from "react";
import {
    Alert,
    Box,
    Button,
    IconButton,
    LinearProgress,
    Modal,
    Paper,
    Stack,
    Tab,
    Typography,
} from "@mui/material";
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CloseIcon from '@mui/icons-material/Close';
import TabContext from "@mui/lab/TabContext";
import TabList from '@mui/lab/TabList';
import TabPanel from '@mui/lab/TabPanel';

const readList = (raw) => {
    if (Array.isArray(raw)) return raw;
    if (raw && typeof raw === 'object') return Object.values(raw);
    if (typeof raw !== 'string') return [];

    const text = raw.trim();
    if (!text || text.toLowerCase() === 'undefined' || text.toLowerCase() === 'null') return [];

    try {
        const parsed = JSON.parse(text);
        if (typeof parsed === 'string' && parsed === text) return [text];
        return readList(parsed);
    } catch {
        return text.split(/\r?\n/).map((value) => value.trim()).filter(Boolean);
    }
};

const getItemText = (item) => {
    if (typeof item === 'string' || typeof item === 'number') return String(item).trim();
    if (!item || typeof item !== 'object') return '';
    return String(item.text ?? item.instruction ?? item.instruccion ?? item.name ?? item.nombre ?? '').trim();
};

const ViewSingleRecetas = ({ row = {}, open, onClose }) => {
    const [valueTab, setValueTab] = useState('1');
    const [activeStep, setActiveStep] = useState(0);
    const recipeKey = row._id ?? row.id ?? row._nombre;

    const ingredients = useMemo(
        () => readList(row._ingredientes).map(getItemText).filter(Boolean),
        [row._ingredientes]
    );
    const instructions = useMemo(
        () => readList(row.Instrucciones).map(getItemText).filter(Boolean),
        [row.Instrucciones]
    );

    useEffect(() => {
        if (open) {
            setValueTab('1');
            setActiveStep(0);
        }
    }, [open, recipeKey]);

    const handleNextStep = () => {
        setActiveStep((current) => Math.min(current + 1, instructions.length));
    };
    const handleBackStep = () => {
        setActiveStep((current) => Math.max(current - 1, 0));
    };
    const handleResetSteps = () => setActiveStep(0);

    const isComplete = instructions.length > 0 && activeStep === instructions.length;
    const progress = instructions.length
        ? (isComplete ? 100 : ((activeStep + 1) / instructions.length) * 100)
        : 0;

    return (
        <Modal
            open={open}
            onClose={onClose}
            aria-labelledby="recipe-detail-title"
            sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2 }}
        >
            <Box
                sx={{
                    bgcolor: 'background.paper',
                    width: '100%',
                    maxWidth: 720,
                    maxHeight: 'calc(100dvh - 32px)',
                    overflowY: 'auto',
                    borderRadius: 3,
                    boxShadow: 24,
                    outline: 0,
                    p: { xs: 2, sm: 3 },
                }}
            >
                <Stack spacing={2}>
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
                        <Box sx={{ minWidth: 0 }}>
                            <Typography
                                variant="overline"
                                sx={{ color: '#2b96b6', fontWeight: 700, letterSpacing: 1.2 }}
                            >
                                DETALLE DE RECETA
                            </Typography>
                            <Typography
                                id="recipe-detail-title"
                                variant="h5"
                                sx={{ color: '#1d3b2f', fontWeight: 700, overflowWrap: 'anywhere' }}
                            >
                                {row._nombre || 'Receta'}
                            </Typography>
                        </Box>
                        <IconButton aria-label="Cerrar detalle" onClick={onClose} size="small">
                            <CloseIcon />
                        </IconButton>
                    </Stack>

                    <TabContext value={valueTab}>
                        <TabList
                            onChange={(_, newValue) => setValueTab(newValue)}
                            aria-label="Información y preparación de la receta"
                            variant="scrollable"
                            allowScrollButtonsMobile
                        >
                            <Tab label="Ingredientes" value="1" />
                            <Tab label="Preparación" value="2" />
                        </TabList>

                        <TabPanel value="1" sx={{ px: { xs: 0, sm: 1 }, py: 2 }}>
                            {ingredients.length ? (
                                <Stack spacing={1}>
                                    <Typography variant="body2" color="text.secondary">
                                        Ingredientes de esta receta
                                    </Typography>
                                    {ingredients.map((ingredient, index) => (
                                        <Paper
                                            key={`${ingredient}-${index}`}
                                            variant="outlined"
                                            sx={{ p: 1.25, borderRadius: 2 }}
                                        >
                                            <Stack direction="row" spacing={1} alignItems="center">
                                                <CheckCircleIcon sx={{ color: '#2bb675', fontSize: 20 }} />
                                                <Typography>{ingredient}</Typography>
                                            </Stack>
                                        </Paper>
                                    ))}
                                </Stack>
                            ) : (
                                <Alert severity="info">Esta receta todavía no tiene ingredientes registrados.</Alert>
                            )}
                        </TabPanel>

                        <TabPanel value="2" sx={{ px: { xs: 0, sm: 1 }, py: 2 }}>
                            {instructions.length ? (
                                <Stack spacing={2}>
                                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                                        <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#1d3b2f' }}>
                                            {isComplete ? 'Preparación completada' : 'Tu preparación'}
                                        </Typography>
                                        <Typography variant="body2" color="text.secondary">
                                            {isComplete
                                                ? `${instructions.length} de ${instructions.length}`
                                                : `Paso ${activeStep + 1} de ${instructions.length}`}
                                        </Typography>
                                    </Stack>
                                    <LinearProgress
                                        variant="determinate"
                                        value={progress}
                                        aria-label="Progreso de preparación"
                                        sx={{ height: 8, borderRadius: 4, bgcolor: 'action.hover' }}
                                    />

                                    {isComplete ? (
                                        <Alert severity="success">
                                            ¡Listo! Disfruta tu receta.
                                        </Alert>
                                    ) : (
                                        <Paper
                                            variant="outlined"
                                            sx={{
                                                minHeight: 160,
                                                p: { xs: 2, sm: 3 },
                                                borderRadius: 3,
                                                display: 'flex',
                                                alignItems: 'center',
                                                bgcolor: 'background.default',
                                            }}
                                        >
                                            <Stack direction="row" spacing={2} alignItems="flex-start">
                                                <Box
                                                    sx={{
                                                        flex: '0 0 auto',
                                                        width: 36,
                                                        height: 36,
                                                        borderRadius: '50%',
                                                        bgcolor: '#2bb675',
                                                        color: '#fff',
                                                        display: 'grid',
                                                        placeItems: 'center',
                                                        fontWeight: 700,
                                                    }}
                                                >
                                                    {activeStep + 1}
                                                </Box>
                                                <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.75 }}>
                                                    {instructions[activeStep]}
                                                </Typography>
                                            </Stack>
                                        </Paper>
                                    )}

                                    <Stack
                                        direction={{ xs: 'column-reverse', sm: 'row' }}
                                        justifyContent="space-between"
                                        spacing={1}
                                    >
                                        {isComplete ? (
                                            <Button variant="outlined" onClick={handleResetSteps} sx={{ textTransform: 'none' }}>
                                                Reiniciar pasos
                                            </Button>
                                        ) : (
                                            <>
                                                <Button
                                                    variant="outlined"
                                                    onClick={handleBackStep}
                                                    disabled={activeStep === 0}
                                                    sx={{ textTransform: 'none' }}
                                                >
                                                    Atrás
                                                </Button>
                                                <Button
                                                    variant="contained"
                                                    onClick={handleNextStep}
                                                    sx={{
                                                        bgcolor: '#2bb675',
                                                        textTransform: 'none',
                                                        '&:hover': { bgcolor: '#229a62' },
                                                    }}
                                                >
                                                    {activeStep === instructions.length - 1 ? 'Finalizar' : 'Siguiente'}
                                                </Button>
                                            </>
                                        )}
                                    </Stack>
                                </Stack>
                            ) : (
                                <Alert severity="info">
                                    Esta receta todavía no tiene instrucciones registradas.
                                </Alert>
                            )}
                        </TabPanel>
                    </TabContext>
                </Stack>
            </Box>
        </Modal>
    );
};

export default ViewSingleRecetas;
