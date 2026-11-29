import {
    Box,
    Button,
    Card,
    CardActions,
    CardContent,
    Chip,
    CircularProgress,
    Divider,
    Modal,
    Stack,
    Typography,
} from "@mui/material";
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import RemoveRedEyeIcon from '@mui/icons-material/RemoveRedEye';
import ShoppingBasketIcon from '@mui/icons-material/ShoppingBasket';
import FormatListNumberedIcon from '@mui/icons-material/FormatListNumbered';
import ButtonComponent from "../../../Button";
import ViewSingleRecetas from "./viewSingleRecetas";
import { plural } from "../tablas";
import Snackbar from '@mui/material/Snackbar';
import ListItemText from '@mui/material/ListItemText';
import ListItemButton from '@mui/material/ListItemButton';
import InputComponent from "../../../../Components/InputComponent";
import { useState, useEffect } from "react";
import List from '@mui/material/List';

const parseRecipeList = (value, fieldName) => {
    let parsedValue = value;
    if (typeof value === 'string') {
        try {
            parsedValue = JSON.parse(value);
        } catch {
            throw new Error(`No se pudieron leer ${fieldName} de una receta.`);
        }
    }

    if (!Array.isArray(parsedValue) || !parsedValue.every((item) => typeof item === 'string')) {
        throw new Error(`El formato de ${fieldName} de una receta no es válido.`);
    }

    return parsedValue;
};

const NewItem = (props) => {
    const [snackBarOpen, setSnackBarOpen] = useState(false);
    const [snackBarMessage, setSnackBarMessage] = useState('');
    const [ingrediente, setIngrediente] = useState("");
    const [ingredientes, setIngredientes] = useState([]);
    const [ingredientesSelected, setIngredientesSelected] = useState([]);
    const [recetaSeleccionada, setRecetaSeleccionada] = useState(null);
    const [recipesConsulted,setRecipesConsulted] = useState([]);
    const [recipesLoading, setRecipesLoading] = useState(false);
    const [recipesSaving, setRecipesSaving] = useState([]);
    const [savedRecipes, setSavedRecipes] = useState([]);
    // 'ingredientes' (paso 1) o 'resultados' (paso 2): los resultados reemplazan al formulario en vez de crecer debajo.
    const [paso, setPaso] = useState('ingredientes');
    const [recetaDetalle, setRecetaDetalle] = useState(null);

    useEffect(() => {
        const item = ingrediente.trim();
        if (!item) {
            setIngredientes([]);
            return undefined;
        }

        const controller = new AbortController();
        const consultar = async () => {
            try {
                const response = await fetch(
                    `${import.meta.env.VITE_URL_ENVIRONMENT}/Recipes/findRecipe/${encodeURIComponent(item)}`,
                    { signal: controller.signal }
                );
                if (!response.ok) {
                    throw new Error(`Error HTTP: ${response.status}`);
                }

                const data = await response.json();
                const rows = Array.isArray(data?.data?.Data) ? data.data.Data : [];
                const items = rows
                    .map((row) => row?.item)
                    .filter((value) => typeof value === 'string' && value.trim())
                    .map((value) => value.trim());
                setIngredientes(items);
            } catch (error) {
                if (error.name === 'AbortError') return;

                console.error("Error al buscar recetas:", error);
                setSnackBarMessage(error.message || "Error al buscar recetas");
                setSnackBarOpen(true);
                setIngredientes([]);
            }
        };

        consultar();
        return () => controller.abort();
    }, [ingrediente]);

    const consultarRecetas = async () => {
        if (ingredientesSelected.length === 0 || recipesLoading) return;

        const recipesPeticion = encodeURIComponent(ingredientesSelected.join(','));
        setRecipesLoading(true);
        setRecipesConsulted([]);

        try {
            const response = await fetch(`${import.meta.env.VITE_URL_ENVIRONMENT}/Recipes/findRecipes/${recipesPeticion}`);
            if (!response.ok) {
                throw new Error(`Error HTTP: ${response.status}`);
            }

            const data = await response.json();
            const rows = data?.data?.Data;
            if (!Array.isArray(rows)) {
                throw new Error('La respuesta del servidor no contiene una lista de recetas válida.');
            }

            const recipesById = new Map();
            rows.forEach((row) => {
                if (!row || row.id == null || typeof row._title !== 'string') {
                    throw new Error('La respuesta contiene una receta con datos incompletos.');
                }

                const id = String(row.id);
                let recipe = recipesById.get(id);
                if (!recipe) {
                    recipe = {
                        id,
                        title: row._title,
                        ingredients: parseRecipeList(row._ingredients, 'los ingredientes'),
                        directions: parseRecipeList(row._directions, 'las instrucciones'),
                        matchedItems: [],
                    };
                    recipesById.set(id, recipe);
                }

                if (typeof row.item === 'string' && !recipe.matchedItems.includes(row.item)) {
                    recipe.matchedItems.push(row.item);
                }
            });

            setRecipesConsulted(Array.from(recipesById.values()));
            setPaso('resultados');
        } catch (error) {
            console.error('Error al consultar recetas:', error);
            setSnackBarMessage(error.message || 'Error al consultar recetas');
            setSnackBarOpen(true);
        } finally {
            setRecipesLoading(false);
        }
    }

    const guardarReceta = async (recipe) => {
        if (savedRecipes.includes(recipe.id) || recipesSaving.includes(recipe.id)) return;

        const formData = new FormData();
        formData.append('mail', localStorage.getItem('correo') || '');
        formData.append('token', localStorage.getItem('barer') || '');
        formData.append('Nombre', recipe.title);
        formData.append('Ingredientes', JSON.stringify(recipe.ingredients));
        formData.append('id_recipe', recipe.id);
        formData.append('guardada', '1');

        setRecipesSaving((saving) => [...saving, recipe.id]);
        try {
            const response = await fetch(`${import.meta.env.VITE_URL_ENVIRONMENT}/Recetas/createReceta`, {
                method: 'POST',
                body: formData,
            });
            const payload = await response.json();
            const result = payload?.data ?? payload;
            const code = Number(result?.Code);

            if (!response.ok || (code !== 200 && code !== 201)) {
                throw new Error(result?.Message || `Error HTTP: ${response.status}`);
            }

            setSavedRecipes((saved) => saved.includes(recipe.id) ? saved : [...saved, recipe.id]);
            setSnackBarMessage(`"${recipe.title}" se guardó en tus recetas.`);
            setSnackBarOpen(true);
        } catch (error) {
            console.error('Error al guardar receta:', error);
            setSnackBarMessage(error.message || 'Error al guardar la receta');
            setSnackBarOpen(true);
        } finally {
            setRecipesSaving((saving) => saving.filter((id) => id !== recipe.id));
        }
    };


    const handleClose = (event, reason) => {
        if (reason === 'clickaway') {
            return;
        }

        setSnackBarOpen(false);
    };
    const handleSelectIngredient = (item) => {
        setRecetaSeleccionada(item);
        setRecipesConsulted([]);
        setIngredientesSelected((selected) =>
            selected.includes(item) ? selected : [...selected, item]
        );
    };

    const handleDeleteIngredient = (item) => {
        setRecipesConsulted([]);
        setIngredientesSelected((selected) => selected.filter((value) => value !== item));
        setRecetaSeleccionada((selected) => selected === item ? null : selected);
    };
    return (
        <>
            <Modal sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                p: { xs: 1, sm: 2 },
            }} open={props.open} onClose={props.onClose} BackdropProps={{
                onClick: (e) => e.stopPropagation()
            }}>

                <Box sx={{
                    bgcolor: 'background.paper',
                    width: '100%',
                    maxWidth: 900,
                    maxHeight: 'calc(100dvh - 16px)',
                    overflowY: 'auto',
                    borderRadius: { xs: 2, sm: 3 },
                    boxShadow: 24,
                    outline: 0,
                    p: { xs: 2, sm: 3 },
                }}>
                    <Stack spacing={{ xs: 2, sm: 2.5 }}>
                        <Box>
                            <Typography variant="overline" sx={{ color: '#2b96b6', fontWeight: 700, letterSpacing: 1.2 }}>
                                RECETAS
                            </Typography>
                            <Typography variant="h5" sx={{ fontWeight: 700, color: '#1d3b2f' }}>
                                {props.title}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                                Añade ingredientes y encuentra recetas que puedas preparar.
                            </Typography>
                        </Box>
                        {paso === 'ingredientes' ? (
                        <>
                        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems="stretch">
                            <Card variant="outlined" sx={{ flex: 1, minWidth: 0, borderRadius: 2 }}>
                                <CardContent sx={{ p: { xs: 1.75, sm: 2 }, '&:last-child': { pb: { xs: 1.75, sm: 2 } } }}>
                                    <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#1d3b2f' }}>
                                        1. Añade ingredientes
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                                        Escribe para ver sugerencias.
                                    </Typography>
                                    <InputComponent
                                        fullWidth
                                        variant="outlined"
                                        label="Ingrediente"
                                        type="text"
                                        value={ingrediente}
                                        onChange={(e) => setIngrediente(e.target.value)}
                                    />
                                    <Box
                                        sx={{
                                            mt: 1.5,
                                            maxHeight: { xs: 170, sm: 220 },
                                            overflowY: 'auto',
                                            border: '1px solid',
                                            borderColor: 'divider',
                                            borderRadius: 2,
                                        }}
                                    >
                                        {ingredientes.length > 0 ? (
                                            <List dense disablePadding sx={{ p: 0.75 }}>
                                                {ingredientes.map((item, index) => (
                                                    <ListItemButton
                                                        key={`${item}-${index}`}
                                                        selected={recetaSeleccionada === item}
                                                        onClick={() => handleSelectIngredient(item)}
                                                        sx={{
                                                            borderRadius: 1.5,
                                                            '&.Mui-selected': { bgcolor: 'rgba(43, 182, 117, 0.12)' },
                                                            '&.Mui-selected:hover': { bgcolor: 'rgba(43, 182, 117, 0.2)' },
                                                        }}
                                                    >
                                                        <ListItemText
                                                            primary={item}
                                                            sx={{ minWidth: 0, '& .MuiListItemText-primary': { overflowWrap: 'anywhere' } }}
                                                        />
                                                    </ListItemButton>
                                                ))}
                                            </List>
                                        ) : (
                                            <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>
                                                {ingrediente.trim()
                                                    ? 'No hay sugerencias para mostrar.'
                                                    : 'Las sugerencias aparecerán aquí.'}
                                            </Typography>
                                        )}
                                    </Box>
                                </CardContent>
                            </Card>
                            <Card variant="outlined" sx={{ flex: 1, minWidth: 0, borderRadius: 2 }}>
                                <CardContent sx={{ p: { xs: 1.75, sm: 2 }, '&:last-child': { pb: { xs: 1.75, sm: 2 } } }}>
                                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                                        <Box>
                                            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#1d3b2f' }}>
                                                2. Tus ingredientes
                                            </Typography>
                                            <Typography variant="body2" color="text.secondary">
                                                Seleccionados
                                            </Typography>
                                        </Box>
                                        <Chip
                                            size="small"
                                            label={ingredientesSelected.length}
                                            sx={{ bgcolor: 'rgba(43, 182, 117, 0.12)', color: '#1d3b2f', fontWeight: 700 }}
                                        />
                                    </Stack>
                                    <Box
                                        sx={{
                                            minHeight: { xs: 110, sm: 170 },
                                            p: 1.5,
                                            borderRadius: 2,
                                            bgcolor: 'action.hover',
                                        }}
                                    >
                                        {ingredientesSelected.length > 0 ? (
                                            <Stack direction="row" useFlexGap flexWrap="wrap" spacing={1}>
                                                {ingredientesSelected.map((item) => (
                                                    <Chip
                                                        key={item}
                                                        size="small"
                                                        label={item}
                                                        onDelete={() => handleDeleteIngredient(item)}
                                                        sx={{ maxWidth: '100%' }}
                                                    />
                                                ))}
                                            </Stack>
                                        ) : (
                                            <Typography variant="body2" color="text.secondary">
                                                Selecciona una sugerencia para agregarla aquí.
                                            </Typography>
                                        )}
                                    </Box>
                                </CardContent>
                            </Card>
                        </Stack>
                        <Stack direction={{ xs: 'column-reverse', sm: 'row' }} spacing={1}>
                            <ButtonComponent
                                variant='outlined'
                                sx={{ color: '#1d3b2f', borderColor: '#1d3b2f', width: { xs: '100%', sm: 'auto' }, textTransform: 'none' }}
                                onClick={props.onClose}
                                text='Cerrar'
                            />
                            <ButtonComponent
                                variant='contained'
                                sx={{ bgcolor: '#2bb675', width: { xs: '100%', sm: 'auto' }, ml: { sm: 'auto' }, textTransform: 'none', '&:hover': { bgcolor: '#229a62' } }}
                                text={recipesLoading ? 'Buscando...' : 'Buscar recetas'}
                                onClick={consultarRecetas}
                                disabled={recipesLoading || ingredientesSelected.length === 0}
                            />
                        </Stack>
                        {recipesLoading && (
                            <Stack direction="row" spacing={1.5} alignItems="center" justifyContent="center" sx={{ py: 2 }}>
                                <CircularProgress size={22} />
                                <Typography variant="body2" color="text.secondary">
                                    Buscando recetas...
                                </Typography>
                            </Stack>
                        )}
                        </>
                        ) : (
                        <>
                            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ xs: 'flex-start', sm: 'center' }}>
                                <Button
                                    startIcon={<ArrowBackIcon />}
                                    onClick={() => setPaso('ingredientes')}
                                    sx={{ textTransform: 'none', color: '#1d3b2f' }}
                                >
                                    Cambiar ingredientes
                                </Button>
                                <Stack direction="row" useFlexGap flexWrap="wrap" spacing={1} alignItems="center">
                                    <Typography variant="body2" color="text.secondary">
                                        {plural(recipesConsulted.length, 'receta', 'recetas')} con:
                                    </Typography>
                                    {ingredientesSelected.map((item) => (
                                        <Chip key={item} size="small" label={item} />
                                    ))}
                                </Stack>
                            </Stack>
                            {recipesConsulted.length === 0 ? (
                                <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 6 }}>
                                    No encontramos recetas con esos ingredientes. Prueba con otra combinación.
                                </Typography>
                            ) : (
                            <Box sx={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 250px), 1fr))',
                                gap: 2,
                            }}>
                                {recipesConsulted.map((recipe) => (
                                    <Card key={recipe.id} variant="outlined" sx={{ display: 'flex', flexDirection: 'column', borderRadius: 2 }}>
                                        <CardContent sx={{ flex: 1 }}>
                                            <Typography variant="h6" sx={{ fontWeight: 700, color: '#1d3b2f', lineHeight: 1.3, overflowWrap: 'anywhere' }}>
                                                {recipe.title}
                                            </Typography>
                                            <Stack direction="row" spacing={1} sx={{ mt: 1.25 }}>
                                                <Chip size="small" icon={<ShoppingBasketIcon />} label={plural(recipe.ingredients.length, 'ingrediente', 'ingredientes')} variant="outlined" />
                                                <Chip size="small" icon={<FormatListNumberedIcon />} label={plural(recipe.directions.length, 'paso', 'pasos')} variant="outlined" />
                                            </Stack>
                                            {recipe.matchedItems.length > 0 && (
                                                <Stack direction="row" useFlexGap flexWrap="wrap" spacing={0.75} alignItems="center" sx={{ mt: 1.5 }}>
                                                    <Typography variant="caption" color="text.secondary">
                                                        Coincide con:
                                                    </Typography>
                                                    {recipe.matchedItems.map((item) => (
                                                        <Chip key={item} size="small" label={item} color="success" variant="outlined" />
                                                    ))}
                                                </Stack>
                                            )}
                                        </CardContent>
                                        <Divider />
                                        <CardActions sx={{ px: 2, py: 1, justifyContent: 'space-between' }}>
                                            <Button
                                                size="small"
                                                startIcon={<RemoveRedEyeIcon />}
                                                sx={{ textTransform: 'none' }}
                                                onClick={() => setRecetaDetalle({
                                                    id: recipe.id,
                                                    _nombre: recipe.title,
                                                    _ingredientes: recipe.ingredients,
                                                    Instrucciones: recipe.directions,
                                                })}
                                            >
                                                Ver
                                            </Button>
                                                <ButtonComponent
                                                    variant={savedRecipes.includes(recipe.id) ? 'outlined' : 'contained'}
                                                    sx={{
                                                        bgcolor: savedRecipes.includes(recipe.id) ? 'transparent' : '#2bb675',
                                                        color: savedRecipes.includes(recipe.id) ? '#1d3b2f' : '#fff',
                                                        borderColor: '#2bb675',
                                                        textTransform: 'none',
                                                        '&:hover': { bgcolor: savedRecipes.includes(recipe.id) ? 'action.hover' : '#229a62' },
                                                    }}
                                                    text={
                                                        recipesSaving.includes(recipe.id)
                                                            ? 'Guardando...'
                                                            : savedRecipes.includes(recipe.id)
                                                                ? 'Guardada'
                                                                : 'Guardar receta'
                                                    }
                                                    onClick={() => guardarReceta(recipe)}
                                                    disabled={recipesSaving.includes(recipe.id) || savedRecipes.includes(recipe.id)}
                                                />
                                        </CardActions>
                                    </Card>
                                ))}
                            </Box>
                            )}
                            <Stack direction="row" justifyContent="flex-end">
                                <ButtonComponent
                                    variant='outlined'
                                    sx={{ color: '#1d3b2f', borderColor: '#1d3b2f', textTransform: 'none' }}
                                    onClick={props.onClose}
                                    text='Cerrar'
                                />
                            </Stack>
                        </>
                        )}
                    </Stack>
                </Box>


            </Modal>
            <ViewSingleRecetas
                open={recetaDetalle !== null}
                row={recetaDetalle ?? {}}
                onClose={() => setRecetaDetalle(null)}
            />
            <Snackbar
                open={snackBarOpen}
                autoHideDuration={6000}
                onClose={handleClose}
                message={snackBarMessage}
            />
        </>
    );
}
export default NewItem;
