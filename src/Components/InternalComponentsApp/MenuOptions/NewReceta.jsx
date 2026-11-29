import {
    Box,
    Breadcrumbs,
    Button,
    Card,
    CardActions,
    CardContent,
    Chip,
    Divider,
    InputAdornment,
    Link,
    Pagination,
    Paper,
    Stack,
    TextField,
    ToggleButton,
    ToggleButtonGroup,
    Typography,
} from "@mui/material";
import CachedIcon from '@mui/icons-material/Cached';
import CreateIcon from '@mui/icons-material/Create';
import AccionesFila from './AccionesFila';
import { estiloTabla, formatearDia, formatearFecha, listaDeTextos, plural, textosTabla, vistaInicial } from './tablas';
import ShoppingBasketIcon from '@mui/icons-material/ShoppingBasket';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AddIcon from '@mui/icons-material/Add';
import FormatListNumberedIcon from '@mui/icons-material/FormatListNumbered';
import SearchIcon from '@mui/icons-material/Search';
import ViewModuleIcon from '@mui/icons-material/ViewModule';
import TableRowsIcon from '@mui/icons-material/TableRows';
import { DataGrid } from '@mui/x-data-grid';
import { dataContext } from "../../Context/MetricsContext";
import { useContext, useState, useEffect, useMemo } from "react";
import ViewSingleRecetas from "./SpecificActions/viewSingleRecetas";
import DeleteReceta from "./SpecificActions/deleteItem";
import Snackbar from '@mui/material/Snackbar';
import NewItem from "./SpecificActions/newItem";

// Sin `coleccion` es "Mis recetas" (consulta todas las guardadas). Con `coleccion` muestra solo las recetas de esa
// colección, que le pasa Colecciones: { nombre, recetas, cargando, onVolver, onAgregar, onQuitar, onActualizar }.
// Ahí la acción de la fila QUITA la receta de la colección; nunca la borra de las guardadas.
const NewReceta = ({ coleccion = null }) => {
    const [rowsPropias, setRows] = useState([]);
    const rowsBD = coleccion ? coleccion.recetas : rowsPropias;
    const [reloadData, setReloadData] = useState(false);
    const [paginationModel, setPaginationModel] = useState({ page: 0, pageSize: 10 });
    const [viewOpenModal, setStatusModal] = useState(false);
    const [deleteReceta, setDelete] = useState(false);
    const [dataRow, setDataRow] = useState([]);
    const [dataRowDelete, setDataRowDelete] = useState([]);
    const [snackBarOpen, setSnackBarOpen] = useState(false);
    const [Message, setMessage] = useState('');
    const [newRecipe, setNewRecipe] = useState(false);
    const [updateRender, setUpdateRender] = useState(false);
    const [searchText, setSearchText] = useState('');
    const [viewMode, setViewMode] = useState(vistaInicial);


    const handCloseNewRecipe = () => {
        setNewRecipe(false);
        setReloadData(prev => !prev);
    }
    const handOpenNewRecipe = () => {
        console.log('Abierto')
        setNewRecipe(true);
    }
    const handleCloseDeleteModal = () => {
        setDelete(false);

    }
    const handleClose = (event, reason) => {
        if (reason === 'clickaway') {
            return;
        }

        setSnackBarOpen(false);
    };
    const handleOpenDeleteModal = (param) => {
        setDataRowDelete(param);
        setDelete(true);
    }
    // En una colección la acción de la fila quita la receta de ella (Colecciones pide la confirmación).
    const accionQuitar = (receta) => (coleccion ? coleccion.onQuitar(receta) : handleOpenDeleteModal(receta.id));
    const textoQuitar = coleccion ? 'Quitar de la colección' : 'Borrar receta';
    const textoVacio = coleccion
        ? 'Esta colección todavía no tiene recetas. Usa "Agregar recetas".'
        : 'No hay recetas para mostrar';

    const handleOpenModal = (param) => {
        setDataRow(param)
        setStatusModal(true);
    }
    const handleCloseModal = () => {
        setStatusModal(false);
    }

    const columns = [
        { field: '_nombre', headerName: 'Nombre', flex: 1, minWidth: 180 },
        {
            field: '_fecha_registro',
            headerName: 'Guardada',
            width: 200,
            valueFormatter: (value) => formatearFecha(value),
        },
        {
            field: 'acciones',
            headerName: 'Acciones',
            width: 110,
            sortable: false,
            filterable: false,
            renderCell: (params) => (
                <AccionesFila
                    que="receta"
                    onVer={() => handleOpenModal(params.row)}
                    onBorrar={() => accionQuitar(params.row)}
                    textoBorrar={textoQuitar}
                    soloQuitar={Boolean(coleccion)}
                />
            ),
        },
    ];



    useEffect(() => {
        if (coleccion) return;
        const formData = new FormData();
        formData.append('mail', localStorage.getItem('correo'));
        formData.append('token', localStorage.getItem('barer'));

        setReloadData(true);
        fetch(`${import.meta.env.VITE_URL_ENVIRONMENT}/Recetas/findAll`, {
            method: 'POST',
            body: formData
        })
            .then((res) => {
                if (!res.ok) {
                    setMessage("Error al consultar las recetas")
                    setSnackBarOpen(true);
                    throw new Error("Error al consultar las recetas");
                }
                setReloadData(false);
                return res.json();
            })
            .then((data) => {
                setReloadData(false);
                if (data?.data?.Code === 200) {
                    // console.log(data);
                    let arrayResult = [];
                    let dataRowBD = [data.data.Data];
                    dataRowBD.forEach((obj) => {
                        for (let subObj in obj) arrayResult.push(obj[subObj]);
                    });

                    const rowsWithId = arrayResult.map((r, idx) => ({id: r._id ?? r.id ?? idx,...r,}));

                    setRows([...rowsWithId]);
                } else if (data?.data?.Code > 300 && data?.data?.Code < 500) {
                    setMessage(data.data.Message);
                    setSnackBarOpen(true);
                    setRows([]);
                } else if (data?.data?.Code >= 500) {
                    setMessage(data.data.Message);
                    setSnackBarOpen(true);
                }
            })
            .catch((err) => {
                console.error(err);
            });
        // eslint-disable-next-line react-hooks/exhaustive-deps -- `coleccion` no cambia mientras la vista está montada
    }, [updateRender]);

    const filteredRows = useMemo(() => {
        const query = searchText.trim().toLocaleLowerCase();
        if (!query) return rowsBD;
        return rowsBD.filter((row) =>
            [row._nombre, row._fecha_registro, row._fecha_registro && formatearFecha(row._fecha_registro)]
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
        <>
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
                            {coleccion && (
                                <Link
                                    component="button"
                                    underline="hover"
                                    color="inherit"
                                    onClick={coleccion.onVolver}
                                    sx={{ cursor: 'pointer' }}
                                >
                                    Colecciones
                                </Link>
                            )}
                            <Typography color="text.primary">{coleccion ? coleccion.nombre : 'Recetas'}</Typography>
                        </Breadcrumbs>
                        {coleccion && (
                            <Button
                                startIcon={<ArrowBackIcon />}
                                onClick={coleccion.onVolver}
                                sx={{ textTransform: 'none', color: '#1d3b2f', ml: -1, mb: 0.5 }}
                            >
                                Volver a colecciones
                            </Button>
                        )}
                        <Stack
                            direction={{ xs: 'column', sm: 'row' }}
                            justifyContent="space-between"
                            alignItems={{ xs: 'stretch', sm: 'center' }}
                            spacing={2}
                        >
                            <Box sx={{ minWidth: 0 }}>
                                <Typography variant="h4" sx={{ fontWeight: 700, color: '#1d3b2f', overflowWrap: 'anywhere' }}>
                                    {coleccion ? coleccion.nombre : 'Mis recetas'}
                                </Typography>
                                <Typography color="text.secondary">
                                    {coleccion
                                        ? 'Recetas de esta colección. Quitarlas de aquí no las borra de tus recetas guardadas.'
                                        : 'Explora y administra las recetas que has guardado.'}
                                </Typography>
                            </Box>
                            <Stack direction="row" spacing={1} flexWrap="wrap">
                                <Button
                                    variant="contained"
                                    onClick={coleccion ? coleccion.onAgregar : handOpenNewRecipe}
                                    startIcon={coleccion ? <AddIcon /> : <CreateIcon />}
                                    sx={{ bgcolor: '#2bb675', '&:hover': { bgcolor: '#229a62' }, textTransform: 'none' }}
                                >
                                    {coleccion ? 'Agregar recetas' : 'Nueva receta'}
                                </Button>
                                <Button
                                    variant="outlined"
                                    onClick={() => (coleccion ? coleccion.onActualizar() : setUpdateRender((previous) => !previous))}
                                    startIcon={<CachedIcon />}
                                    disabled={coleccion ? coleccion.cargando : reloadData}
                                    sx={{ borderColor: '#2bb675', color: '#1d3b2f', textTransform: 'none' }}
                                >
                                    {(coleccion ? coleccion.cargando : reloadData) ? 'Cargando...' : 'Actualizar'}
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
                                    Listado de recetas
                                </Typography>
                                <Typography variant="body2" color="text.secondary">
                                    {rowsBD.length} {rowsBD.length === 1 ? 'receta' : 'recetas'}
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
                                    sx={estiloTabla}
                                    rows={filteredRows}
                                    columns={columns}
                                    pagination
                                    paginationModel={paginationModel}
                                    onPaginationModelChange={setPaginationModel}
                                    pageSizeOptions={[10, 20, 30, 50, 100]}
                                    disableRowSelectionOnClick
                                    loading={coleccion?.cargando}
                                    localeText={textosTabla(textoVacio)}
                                />
                            </Box>
                        ) : (
                            <Stack spacing={2} sx={{ flex: 1, minHeight: 300 }}>
                                {paginatedRows.length > 0 ? (
                                    <Box sx={{
                                        display: 'grid',
                                        gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))',
                                        gap: 2,
                                        alignContent: 'start',
                                    }}>
                                        {paginatedRows.map((receta) => {
                                            const ingredientes = listaDeTextos(receta._ingredientes);
                                            const pasos = listaDeTextos(receta.Instrucciones);
                                            return (
                                            <Card key={receta.id} variant="outlined" sx={{ display: 'flex', flexDirection: 'column', borderRadius: 2, transition: 'box-shadow .2s', '&:hover': { boxShadow: 3 } }}>
                                                <CardContent sx={{ flex: 1 }}>
                                                    <Typography variant="h6" sx={{ fontWeight: 700, color: '#1d3b2f', overflowWrap: 'anywhere', lineHeight: 1.3 }}>
                                                        {receta._nombre}
                                                    </Typography>
                                                    <Stack direction="row" spacing={1} sx={{ mt: 1.25, mb: 1.5 }}>
                                                        <Chip size="small" icon={<ShoppingBasketIcon />} label={plural(ingredientes.length, 'ingrediente', 'ingredientes')} color="success" variant="outlined" />
                                                        <Chip size="small" icon={<FormatListNumberedIcon />} label={plural(pasos.length, 'paso', 'pasos')} variant="outlined" />
                                                    </Stack>
                                                    {ingredientes.length > 0 && (
                                                        <Box component="ul" sx={{ m: 0, pl: 2.25, color: 'text.secondary' }}>
                                                            {ingredientes.slice(0, 3).map((item, i) => (
                                                                <Typography component="li" variant="body2" key={`${item}-${i}`} noWrap title={item}>
                                                                    {item}
                                                                </Typography>
                                                            ))}
                                                            {ingredientes.length > 3 && (
                                                                <Typography component="li" variant="body2" sx={{ listStyle: 'none', ml: -2.25, mt: 0.5, fontStyle: 'italic' }}>
                                                                    y {plural(ingredientes.length - 3, 'ingrediente más', 'ingredientes más')}
                                                                </Typography>
                                                            )}
                                                        </Box>
                                                    )}
                                                </CardContent>
                                                <Divider />
                                                <CardActions sx={{ px: 2, py: 1, justifyContent: 'space-between' }}>
                                                    <Typography variant="caption" color="text.secondary">
                                                        Guardada el {formatearDia(receta._fecha_registro)}
                                                    </Typography>
                                                    <AccionesFila
                                                        que="receta"
                                                        onVer={() => handleOpenModal(receta)}
                                                        onBorrar={() => accionQuitar(receta)}
                                                        textoBorrar={textoQuitar}
                                                        soloQuitar={Boolean(coleccion)}
                                                    />
                                                </CardActions>
                                            </Card>
                                            );
                                        })}
                                    </Box>
                                ) : (
                                    <Typography color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>
                                        {coleccion?.cargando ? 'Cargando recetas...' : textoVacio}
                                    </Typography>
                                )}
                                {pageCount > 1 && (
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
                    <ViewSingleRecetas row={dataRow} open={viewOpenModal} onClose={handleCloseModal} />
                    <DeleteReceta title='¿Desea eliminar la receta?' value={'0'} route={'/recetaChangeStatus'} open={deleteReceta} id={dataRowDelete} onClose={handleCloseDeleteModal} onSuccess={() => setUpdateRender(valuePrevio => !valuePrevio)} />
                    <NewItem title='Nueva Receta' open={newRecipe} onClose={handCloseNewRecipe} />
                </Stack>
            </Box>
            <Snackbar
                open={snackBarOpen}
                autoHideDuration={3000}
                onClose={handleClose}
                message={Message}
            />
        </>
    );
};

export default NewReceta;
