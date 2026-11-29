import { useContext, useEffect, useMemo, useState } from "react";
import {
    Box,
    Breadcrumbs,
    Button,
    ButtonGroup,
    Card,
    CardActions,
    CardContent,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    InputAdornment,
    List,
    ListItem,
    ListItemText,
    Link,
    Pagination,
    Paper,
    Snackbar,
    Stack,
    TextField,
    ToggleButton,
    ToggleButtonGroup,
    Typography,
} from "@mui/material";
import CachedIcon from '@mui/icons-material/Cached';
import CreateIcon from '@mui/icons-material/Create';
import RemoveRedEyeIcon from '@mui/icons-material/RemoveRedEye';
import DeleteIcon from '@mui/icons-material/Delete';
import SearchIcon from '@mui/icons-material/Search';
import ViewModuleIcon from '@mui/icons-material/ViewModule';
import TableRowsIcon from '@mui/icons-material/TableRows';
import { DataGrid } from '@mui/x-data-grid';
import { dataContext } from "../../Context/MetricsContext";
import Alert from '@mui/material/Alert';

const createAuthFormData = (fields = {}) => {
    const formData = new FormData();
    formData.append('mail', localStorage.getItem('correo') || '');
    formData.append('token', localStorage.getItem('barer') || '');
    Object.entries(fields).forEach(([key, value]) => formData.append(key, String(value)));
    return formData;
};

const readApiResult = async (response) => {
    let payload;
    try {
        payload = await response.json();
    } catch {
        throw new Error('El servidor devolvió una respuesta inválida.');
    }

    const result = payload?.data ?? payload;
    const code = Number(result?.Code);
    if (!response.ok || !Number.isFinite(code) || code < 200 || code >= 300) {
        throw new Error(result?.Message || `Error HTTP: ${response.status}`);
    }

    return result;
};

const NewCollection = () => {
    const [rowsBD, setRows] = useState([]);
    const [isLoading, setLoading] = useState(true);
    const [refreshKey, setRefreshKey] = useState(0);
    const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 10 });
    const [searchText, setSearchText] = useState('');
    const [viewMode, setViewMode] = useState('table');
    const [createDialogOpen, setCreateDialogOpen] = useState(false);
    const [collectionName, setCollectionName] = useState('');
    const [isCreating, setCreating] = useState(false);
    const [activeCollection, setActiveCollection] = useState(null);
    const [collectionDialogOpen, setCollectionDialogOpen] = useState(false);
    const [collectionRecipes, setCollectionRecipes] = useState([]);
    const [isLoadingCollection, setLoadingCollection] = useState(false);
    const [addRecipesDialogOpen, setAddRecipesDialogOpen] = useState(false);
    const [availableRecipes, setAvailableRecipes] = useState([]);
    const [isLoadingAvailableRecipes, setLoadingAvailableRecipes] = useState(false);
    const [busyRecipeIds, setBusyRecipeIds] = useState([]);
    const [collectionToDelete, setCollectionToDelete] = useState(null);
    const [isDeleting, setDeleting] = useState(false);
    const [snackbarOpen, setSnackbarOpen] = useState(false);
    const [snackbarMessage, setSnackbarMessage] = useState('');
    const [snackbarSeverity, setSnackbarSeverity] = useState('success');

    const notify = (message, severity = 'success') => {
        setSnackbarMessage(message);
        setSnackbarSeverity(severity);
        setSnackbarOpen(true);
    };

    const handleOpenCollection = async (collection) => {
        setActiveCollection(collection);
        setCollectionDialogOpen(true);
        setLoadingCollection(true);

        try {
            const response = await fetch(`${import.meta.env.VITE_URL_ENVIRONMENT}/Recetas/viewCollection`, {
                method: 'POST',
                body: createAuthFormData({ id: collection.id }),
            });
            const result = await readApiResult(response);
            if (!Array.isArray(result.Data)) {
                throw new Error('La respuesta no contiene una lista de recetas válida.');
            }

            setActiveCollection(result.Collection || collection);
            setCollectionRecipes(result.Data);
        } catch (error) {
            console.error('Error al consultar la colección:', error);
            notify(error.message || 'Error al consultar la colección', 'error');
            setCollectionRecipes([]);
        } finally {
            setLoadingCollection(false);
        }
    };

    const columns = [
        { field: '_nombre', headerName: 'Nombre', flex: 1 },
        { field: '_fecha_registro', headerName: 'Fecha', width: 180 },
        { field: 'Cantidad de Recetas', headerName: 'Cantidad de Recetas', width: 180 },
        {
            field: 'acciones',
            headerName: 'Acciones',
            width: 220,
            sortable: false,
            filterable: false,
            renderCell: (params) => (
                <ButtonGroup>
                    <Button
                        variant="outlined"
                        size="small"
                        sx={{ color: '#2b96b6', borderColor: '#2b96b6' }}
                        startIcon={<RemoveRedEyeIcon />}
                        onClick={() => handleOpenCollection(params.row)}
                    >
                        Ver
                    </Button>
                    <Button
                        variant="contained"
                        size="small"
                        sx={{ bgcolor: '#b6342b', '&:hover': { bgcolor: '#982a23' } }}
                        startIcon={<DeleteIcon />}
                        onClick={() => setCollectionToDelete(params.row)}
                    >
                        Borrar
                    </Button>
                </ButtonGroup>
            ),
        },
    ];

    useEffect(() => {
        let cancelled = false;
        const loadCollections = async () => {
            setLoading(true);
            try {
                const response = await fetch(`${import.meta.env.VITE_URL_ENVIRONMENT}/Recetas/viewAllCollection`, {
                    method: 'POST',
                    body: createAuthFormData({ getAllCollection: '1' }),
                });
                const result = await readApiResult(response);
                if (!Array.isArray(result.Data)) {
                    throw new Error('La respuesta no contiene una lista de colecciones válida.');
                }

                if (!cancelled) {
                    setRows(result.Data.map((row) => ({ ...row, id: row.id })));
                }
            } catch (error) {
                console.error('Error al consultar las colecciones:', error);
                if (!cancelled) {
                    setRows([]);
                    setSnackbarMessage(error.message || 'Error al consultar las colecciones');
                    setSnackbarSeverity('error');
                    setSnackbarOpen(true);
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        loadCollections();
        return () => { cancelled = true; };
    }, [refreshKey]);

    const handleCreateCollection = async () => {
        const nombre = collectionName.trim();
        if (!nombre) {
            notify('Escribe un nombre para la colección.');
            return;
        }

        setCreating(true);
        try {
            const response = await fetch(`${import.meta.env.VITE_URL_ENVIRONMENT}/Recetas/createCollection`, {
                method: 'POST',
                body: createAuthFormData({ nombre }),
            });
            const result = await readApiResult(response);
            setCreateDialogOpen(false);
            setCollectionName('');
            setRefreshKey((key) => key + 1);
            notify(result.Message || 'Colección creada.');
        } catch (error) {
            console.error('Error al crear la colección:', error);
            notify(error.message || 'Error al crear la colección', 'error');
        } finally {
            setCreating(false);
        }
    };

    const handleOpenAddRecipes = async () => {
        setAddRecipesDialogOpen(true);
        setLoadingAvailableRecipes(true);
        try {
            const response = await fetch(`${import.meta.env.VITE_URL_ENVIRONMENT}/Recetas/findAll`, {
                method: 'POST',
                body: createAuthFormData(),
            });
            let payload;
            try {
                payload = await response.json();
            } catch {
                throw new Error('El servidor devolvió una respuesta inválida.');
            }

            const result = payload?.data ?? payload;
            if (!response.ok) {
                throw new Error(result?.Message || `Error HTTP: ${response.status}`);
            }
            if (Number(result?.Code) === 404) {
                setAvailableRecipes([]);
                return;
            }
            if (Number(result?.Code) !== 200 || !Array.isArray(result.Data)) {
                throw new Error(result?.Message || 'No se pudieron cargar tus recetas guardadas.');
            }

            const collectionRecipeIds = new Set(collectionRecipes.map((recipe) => String(recipe.id)));
            setAvailableRecipes(result.Data.filter((recipe) => !collectionRecipeIds.has(String(recipe.id))));
        } catch (error) {
            console.error('Error al consultar las recetas guardadas:', error);
            notify(error.message || 'Error al consultar las recetas guardadas', 'error');
            setAvailableRecipes([]);
        } finally {
            setLoadingAvailableRecipes(false);
        }
    };

    const handleAddRecipe = async (recipe) => {
        if (!activeCollection || busyRecipeIds.includes(String(recipe.id))) return;
        const recipeId = String(recipe.id);
        setBusyRecipeIds((ids) => [...ids, recipeId]);

        try {
            const response = await fetch(`${import.meta.env.VITE_URL_ENVIRONMENT}/Recetas/addRecipeToCollection`, {
                method: 'POST',
                body: createAuthFormData({ collectionId: activeCollection.id, recipeId }),
            });
            const result = await readApiResult(response);
            setCollectionRecipes((recipes) =>
                recipes.some((item) => String(item.id) === recipeId) ? recipes : [recipe, ...recipes]
            );
            setAvailableRecipes((recipes) => recipes.filter((item) => String(item.id) !== recipeId));
            setRows((rows) => rows.map((row) => (
                String(row.id) === String(activeCollection.id)
                    ? { ...row, 'Cantidad de Recetas': Number(row['Cantidad de Recetas'] || 0) + (Number(result.Code) === 201 ? 1 : 0) }
                    : row
            )));
            notify(result.Message || 'Receta agregada a la colección.');
        } catch (error) {
            console.error('Error al agregar la receta a la colección:', error);
            notify(error.message || 'Error al agregar la receta a la colección', 'error');
        } finally {
            setBusyRecipeIds((ids) => ids.filter((id) => id !== recipeId));
        }
    };

    const handleRemoveRecipe = async (recipe) => {
        if (!activeCollection || busyRecipeIds.includes(String(recipe.id))) return;
        const recipeId = String(recipe.id);
        setBusyRecipeIds((ids) => [...ids, recipeId]);

        try {
            const response = await fetch(`${import.meta.env.VITE_URL_ENVIRONMENT}/Recetas/removeRecipeFromCollection`, {
                method: 'POST',
                body: createAuthFormData({ collectionId: activeCollection.id, recipeId }),
            });
            const result = await readApiResult(response);
            setCollectionRecipes((recipes) => recipes.filter((item) => String(item.id) !== recipeId));
            setRows((rows) => rows.map((row) => (
                String(row.id) === String(activeCollection.id)
                    ? { ...row, 'Cantidad de Recetas': Math.max(0, Number(row['Cantidad de Recetas'] || 0) - 1) }
                    : row
            )));
            notify(result.Message || 'Receta retirada de la colección.');
        } catch (error) {
            console.error('Error al retirar la receta de la colección:', error);
            notify(error.message || 'Error al retirar la receta de la colección', 'error');
        } finally {
            setBusyRecipeIds((ids) => ids.filter((id) => id !== recipeId));
        }
    };

    const handleDeleteCollection = async () => {
        if (!collectionToDelete) return;
        setDeleting(true);
        try {
            const response = await fetch(`${import.meta.env.VITE_URL_ENVIRONMENT}/Recetas/deleteCollection`, {
                method: 'POST',
                body: createAuthFormData({ id: collectionToDelete.id }),
            });
            const result = await readApiResult(response);
            setRows((rows) => rows.filter((row) => String(row.id) !== String(collectionToDelete.id)));
            if (String(activeCollection?.id) === String(collectionToDelete.id)) {
                setCollectionDialogOpen(false);
                setActiveCollection(null);
                setCollectionRecipes([]);
            }
            setCollectionToDelete(null);
            notify(result.Message || 'Colección eliminada.');
        } catch (error) {
            console.error('Error al eliminar la colección:', error);
            notify(error.message || 'Error al eliminar la colección', 'error');
        } finally {
            setDeleting(false);
        }
    };

    const handleSnackbarClose = (event, reason) => {
        if (reason === 'clickaway') return;
        setSnackbarOpen(false);
    };

    const filteredRows = useMemo(() => {
        const query = searchText.trim().toLocaleLowerCase();
        if (!query) return rowsBD;
        return rowsBD.filter((row) =>
            [row._nombre, row._fecha_registro, row['Cantidad de Recetas']]
                .filter(Boolean)
                .some((value) => String(value).toLocaleLowerCase().includes(query))
        );
    }, [rowsBD, searchText]);
    const pageCount = Math.ceil(filteredRows.length / paginationModel.pageSize);
    const currentPage = Math.min(paginationModel.page, Math.max(pageCount - 1, 0));
    const paginatedRows = filteredRows.slice(
        currentPage * paginationModel.pageSize,
        (currentPage + 1) * paginationModel.pageSize
    );

    useEffect(() => {
        if (paginationModel.page !== currentPage) {
            setPaginationModel((previous) => ({ ...previous, page: currentPage }));
        }
    }, [currentPage, paginationModel.page]);

    const handleSearchChange = (event) => {
        setSearchText(event.target.value);
        setPaginationModel((previous) => ({ ...previous, page: 0 }));
    };

    const { openDrawer, setOptions } = useContext(dataContext);

    return (
        <Box
            component="main"
            sx={{
                height: "calc(100vh - 64px)",
                ml: openDrawer ? "270px" : "20px",
                px: { xs: 2, md: 3 },
                pb: 2,
                transition: "margin .3s ease",
                overflowY: "auto",
                mt: "64px",
                boxSizing: "border-box",
            }}
        >
            <Stack spacing={2.5} sx={{ height: '100%' }}>
                <Box>
                    <Breadcrumbs aria-label="migas de pan" sx={{ mb: 1 }}>
                        <Link
                            component="button"
                            underline="hover"
                            color="inherit"
                            onClick={() => setOptions('dashboard')}
                            sx={{ cursor: 'pointer' }}
                        >
                            Inicio
                        </Link>
                        <Typography color="text.primary">Colecciones</Typography>
                    </Breadcrumbs>
                    <Stack
                        direction={{ xs: 'column', sm: 'row' }}
                        justifyContent="space-between"
                        alignItems={{ xs: 'stretch', sm: 'center' }}
                        spacing={2}
                    >
                        <Box>
                            <Typography variant="h4" sx={{ fontWeight: 700, color: '#1d3b2f' }}>
                                Mis colecciones
                            </Typography>
                            <Typography color="text.secondary">
                                Organiza tus recetas en colecciones personales.
                            </Typography>
                        </Box>
                        <Stack direction="row" spacing={1} flexWrap="wrap">
                            <Button
                                variant="contained"
                                startIcon={<CreateIcon />}
                                onClick={() => setCreateDialogOpen(true)}
                                sx={{ bgcolor: '#2bb675', textTransform: 'none' }}
                            >
                                Nueva colección
                            </Button>
                            <Button
                                variant="outlined"
                                startIcon={<CachedIcon />}
                                onClick={() => setRefreshKey((key) => key + 1)}
                                disabled={isLoading}
                                sx={{ borderColor: '#2bb675', color: '#1d3b2f', textTransform: 'none' }}
                            >
                                {isLoading ? 'Cargando...' : 'Actualizar'}
                            </Button>
                        </Stack>
                    </Stack>
                </Box>
                <Paper
                    elevation={0}
                    sx={{
                        p: { xs: 1.5, sm: 2 },
                        border: '1px solid',
                        borderColor: 'divider',
                        borderRadius: 3,
                        display: 'flex',
                        flexDirection: 'column',
                        flex: 1,
                        minHeight: 360,
                    }}
                >
                    <Stack
                        direction={{ xs: 'column', sm: 'row' }}
                        justifyContent="space-between"
                        alignItems={{ xs: 'stretch', sm: 'center' }}
                        spacing={1.5}
                        sx={{ mb: 2 }}
                    >
                        <Box>
                            <Typography variant="h6" sx={{ fontWeight: 700 }}>
                                Listado de colecciones
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                                {rowsBD.length} {rowsBD.length === 1 ? 'colección' : 'colecciones'}
                            </Typography>
                        </Box>
                        <TextField
                            size="small"
                            placeholder="Buscar por nombre o fecha"
                            value={searchText}
                            onChange={handleSearchChange}
                            sx={{ width: { xs: '100%', sm: 290 } }}
                            InputProps={{
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <SearchIcon fontSize="small" />
                                    </InputAdornment>
                                ),
                            }}
                        />
                        <ToggleButtonGroup
                            value={viewMode}
                            exclusive
                            size="small"
                            aria-label="Modo de visualización"
                            onChange={(_, mode) => mode && setViewMode(mode)}
                        >
                            <ToggleButton value="table" aria-label="Vista de tabla">
                                <TableRowsIcon fontSize="small" />
                            </ToggleButton>
                            <ToggleButton value="cards" aria-label="Vista de tarjetas">
                                <ViewModuleIcon fontSize="small" />
                            </ToggleButton>
                        </ToggleButtonGroup>
                    </Stack>
                    {viewMode === 'table' ? (
                        <Box sx={{ flex: 1, minHeight: 300, width: '100%' }}>
                            <DataGrid
                                sx={{
                                    border: 0,
                                    "& .MuiDataGrid-columnHeaderTitle": { fontWeight: 700 },
                                    '& .MuiDataGrid-columnHeaders': { bgcolor: 'action.hover' },
                                }}
                                rows={filteredRows}
                                columns={columns}
                                loading={isLoading}
                                pagination
                                paginationModel={paginationModel}
                                onPaginationModelChange={setPaginationModel}
                                pageSizeOptions={[10, 20, 30, 50, 100]}
                                disableRowSelectionOnClick
                                localeText={{ noRowsLabel: 'No hay colecciones para mostrar' }}
                            />
                        </Box>
                    ) : (
                        <Stack spacing={2} sx={{ flex: 1, minHeight: 300 }}>
                            {isLoading ? (
                                <Typography color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>
                                    Cargando colecciones...
                                </Typography>
                            ) : paginatedRows.length > 0 ? (
                                <Box sx={{
                                    display: 'grid',
                                    gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))',
                                    gap: 2,
                                    alignContent: 'start',
                                }}>
                                    {paginatedRows.map((collection) => (
                                        <Card key={collection.id} variant="outlined" sx={{ borderRadius: 2 }}>
                                            <CardContent>
                                                <Typography variant="h6" sx={{ fontWeight: 700, color: '#1d3b2f', overflowWrap: 'anywhere' }}>
                                                    {collection._nombre}
                                                </Typography>
                                                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                                                    Fecha: {collection._fecha_registro || 'Sin fecha'}
                                                </Typography>
                                                <Typography variant="body2" color="text.secondary">
                                                    Recetas: {collection['Cantidad de Recetas'] ?? 0}
                                                </Typography>
                                            </CardContent>
                                            <CardActions sx={{ px: 2, pb: 2, pt: 0 }}>
                                                <Button
                                                    variant="outlined"
                                                    size="small"
                                                    startIcon={<RemoveRedEyeIcon />}
                                                    onClick={() => handleOpenCollection(collection)}
                                                >
                                                    Ver
                                                </Button>
                                                <Button
                                                    variant="text"
                                                    color="error"
                                                    size="small"
                                                    startIcon={<DeleteIcon />}
                                                    onClick={() => setCollectionToDelete(collection)}
                                                >
                                                    Borrar
                                                </Button>
                                            </CardActions>
                                        </Card>
                                    ))}
                                </Box>
                            ) : (
                                <Typography color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>
                                    No hay colecciones para mostrar
                                </Typography>
                            )}
                            {!isLoading && pageCount > 1 && (
                                <Pagination
                                    count={pageCount}
                                    page={currentPage + 1}
                                    onChange={(_, page) => setPaginationModel((previous) => ({ ...previous, page: page - 1 }))}
                                    sx={{ alignSelf: 'center', mt: 'auto' }}
                                />
                            )}
                        </Stack>
                    )}
                </Paper>
            </Stack>
            <Dialog
                open={createDialogOpen}
                onClose={() => !isCreating && setCreateDialogOpen(false)}
                fullWidth
                maxWidth="xs"
            >
                <DialogTitle>Nueva colección</DialogTitle>
                <DialogContent>
                    <TextField
                        autoFocus
                        fullWidth
                        margin="dense"
                        label="Nombre"
                        value={collectionName}
                        onChange={(event) => setCollectionName(event.target.value)}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter' && !isCreating) handleCreateCollection();
                        }}
                        inputProps={{ maxLength: 191 }}
                    />
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button onClick={() => setCreateDialogOpen(false)} disabled={isCreating}>
                        Cancelar
                    </Button>
                    <Button
                        variant="contained"
                        onClick={handleCreateCollection}
                        disabled={isCreating || !collectionName.trim()}
                        sx={{ bgcolor: '#2bb675', textTransform: 'none' }}
                    >
                        {isCreating ? 'Creando...' : 'Crear'}
                    </Button>
                </DialogActions>
            </Dialog>
            <Dialog
                open={collectionDialogOpen}
                onClose={() => setCollectionDialogOpen(false)}
                fullWidth
                maxWidth="sm"
            >
                <DialogTitle>{activeCollection?._nombre || 'Colección'}</DialogTitle>
                <DialogContent dividers>
                    {isLoadingCollection ? (
                        <Stack direction="row" spacing={1.5} alignItems="center" justifyContent="center" sx={{ py: 4 }}>
                            <CircularProgress size={22} />
                            <Typography color="text.secondary">Cargando recetas...</Typography>
                        </Stack>
                    ) : collectionRecipes.length > 0 ? (
                        <List disablePadding>
                            {collectionRecipes.map((recipe) => (
                                <ListItem
                                    key={recipe.id}
                                    divider
                                    secondaryAction={
                                        <Button
                                            size="small"
                                            color="error"
                                            disabled={busyRecipeIds.includes(String(recipe.id))}
                                            onClick={() => handleRemoveRecipe(recipe)}
                                        >
                                            Quitar
                                        </Button>
                                    }
                                >
                                    <ListItemText
                                        primary={recipe._nombre}
                                        secondary={recipe._fecha_registro ? `Guardada: ${recipe._fecha_registro}` : undefined}
                                        sx={{ pr: 8 }}
                                    />
                                </ListItem>
                            ))}
                        </List>
                    ) : (
                        <Typography color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>
                            Esta colección todavía no tiene recetas.
                        </Typography>
                    )}
                </DialogContent>
                <DialogActions sx={{ px: 3, py: 2 }}>
                    <Button
                        variant="contained"
                        startIcon={<CreateIcon />}
                        onClick={handleOpenAddRecipes}
                        disabled={isLoadingCollection}
                        sx={{ bgcolor: '#2bb675', textTransform: 'none' }}
                    >
                        Añadir receta
                    </Button>
                    <Button onClick={() => setCollectionDialogOpen(false)}>Cerrar</Button>
                </DialogActions>
            </Dialog>
            <Dialog
                open={addRecipesDialogOpen}
                onClose={() => setAddRecipesDialogOpen(false)}
                fullWidth
                maxWidth="sm"
            >
                <DialogTitle>Añadir recetas guardadas</DialogTitle>
                <DialogContent dividers>
                    {isLoadingAvailableRecipes ? (
                        <Stack direction="row" spacing={1.5} alignItems="center" justifyContent="center" sx={{ py: 4 }}>
                            <CircularProgress size={22} />
                            <Typography color="text.secondary">Cargando tus recetas...</Typography>
                        </Stack>
                    ) : availableRecipes.length > 0 ? (
                        <List disablePadding>
                            {availableRecipes.map((recipe) => (
                                <ListItem
                                    key={recipe.id}
                                    divider
                                    secondaryAction={
                                        <Button
                                            size="small"
                                            variant="outlined"
                                            disabled={busyRecipeIds.includes(String(recipe.id))}
                                            onClick={() => handleAddRecipe(recipe)}
                                        >
                                            {busyRecipeIds.includes(String(recipe.id)) ? 'Añadiendo...' : 'Añadir'}
                                        </Button>
                                    }
                                >
                                    <ListItemText primary={recipe._nombre} sx={{ pr: 9 }} />
                                </ListItem>
                            ))}
                        </List>
                    ) : (
                        <Typography color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>
                            No tienes otras recetas guardadas para añadir.
                        </Typography>
                    )}
                </DialogContent>
                <DialogActions sx={{ px: 3, py: 2 }}>
                    <Button onClick={() => setAddRecipesDialogOpen(false)}>Cerrar</Button>
                </DialogActions>
            </Dialog>
            <Dialog
                open={Boolean(collectionToDelete)}
                onClose={() => !isDeleting && setCollectionToDelete(null)}
                fullWidth
                maxWidth="xs"
            >
                <DialogTitle>¿Eliminar colección?</DialogTitle>
                <DialogContent>
                    <Typography color="text.secondary">
                        Se eliminará “{collectionToDelete?._nombre}” y los vínculos con sus recetas. Las recetas guardadas no se borrarán.
                    </Typography>
                </DialogContent>
                <DialogActions sx={{ px: 3, pb: 2 }}>
                    <Button onClick={() => setCollectionToDelete(null)} disabled={isDeleting}>
                        Cancelar
                    </Button>
                    <Button
                        color="error"
                        variant="contained"
                        onClick={handleDeleteCollection}
                        disabled={isDeleting}
                    >
                        {isDeleting ? 'Eliminando...' : 'Eliminar'}
                    </Button>
                </DialogActions>
            </Dialog>
            <Snackbar
                open={snackbarOpen}
                autoHideDuration={5000}
                onClose={handleSnackbarClose}
            >
                <Alert
                    severity={snackbarSeverity}
                    onClose={() => setSnackbarOpen(false)}
                    sx={{ width: '100%' }}
                >
                    {snackbarMessage}
                </Alert>
            </Snackbar>
        </Box>
    );
};

export default NewCollection;
