import {
    Box,
    Breadcrumbs,
    Button,
    Card,
    CardActions,
    CardContent,
    InputAdornment,
    Link,
    Pagination,
    Paper,
    Stack,
    TextField,
    ToggleButton,
    ToggleButtonGroup,
    Typography,
    ButtonGroup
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
import { useContext, useState, useEffect, useMemo } from "react";
import ViewSingleRecetas from "./SpecificActions/viewSingleRecetas";
import DeleteReceta from "./SpecificActions/deleteItem";
import Snackbar from '@mui/material/Snackbar';
import NewItem from "./SpecificActions/newItem";

const NewReceta = () => {
    const [rowsBD, setRows] = useState([]);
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
    const [viewMode, setViewMode] = useState('table');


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

    const handleOpenModal = (param) => {
        setDataRow(param)
        setStatusModal(true);
    }
    const handleCloseModal = () => {
        setStatusModal(false);
    }

    const columns = [
        { field: 'id', headerName: 'ID', width: 90 },
        { field: '_nombre', headerName: 'Nombre', flex: 1 },
        { field: '_fecha_registro', headerName: 'Fecha', width: 180 },

        {
            field: 'acciones',
            headerName: 'Acciones',
            width: 220,
            sortable: false,
            filterable: false,
            renderCell: (params) => (
                <ButtonGroup>
                    <Button variant="outlined" size="small" sx={{ background: '#2b96b6ff', color: 'white' }} onClick={() => handleOpenModal(params.row)} startIcon={<RemoveRedEyeIcon sx={{ color: 'white' }} />}>
                        Ver
                    </Button>
                    <Button variant="contained" size="small" sx={{ background: '#b6342bff' }} onClick={() => handleOpenDeleteModal(params.row.id)} startIcon={<DeleteIcon />}>
                        Borrar
                    </Button>
                </ButtonGroup>
            ),
        },
    ];



    useEffect(() => {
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
    }, [updateRender]);

    const filteredRows = useMemo(() => {
        const query = searchText.trim().toLocaleLowerCase();
        if (!query) return rowsBD;
        return rowsBD.filter((row) =>
            [row._nombre, row._fecha_registro]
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
                            <Typography color="text.primary">Recetas</Typography>
                        </Breadcrumbs>
                        <Stack
                            direction={{ xs: 'column', sm: 'row' }}
                            justifyContent="space-between"
                            alignItems={{ xs: 'stretch', sm: 'center' }}
                            spacing={2}
                        >
                            <Box>
                                <Typography variant="h4" sx={{ fontWeight: 700, color: '#1d3b2f' }}>
                                    Mis recetas
                                </Typography>
                                <Typography color="text.secondary">
                                    Explora y administra las recetas que has guardado.
                                </Typography>
                            </Box>
                            <Stack direction="row" spacing={1} flexWrap="wrap">
                                <Button
                                    variant="contained"
                                    onClick={handOpenNewRecipe}
                                    startIcon={<CreateIcon />}
                                    sx={{ bgcolor: '#2bb675', '&:hover': { bgcolor: '#229a62' }, textTransform: 'none' }}
                                >
                                    Nueva receta
                                </Button>
                                <Button
                                    variant="outlined"
                                    onClick={() => setUpdateRender((previous) => !previous)}
                                    startIcon={<CachedIcon />}
                                    disabled={reloadData}
                                    sx={{ borderColor: '#2bb675', color: '#1d3b2f', textTransform: 'none' }}
                                >
                                    {reloadData ? 'Cargando...' : 'Actualizar'}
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
                                    sx={{
                                        border: 0,
                                        "& .MuiDataGrid-columnHeaderTitle": {
                                            fontWeight: 700,
                                        },
                                        '& .MuiDataGrid-columnHeaders': {
                                            bgcolor: 'action.hover',
                                        },
                                    }}
                                    rows={filteredRows}
                                    columns={columns}
                                    pagination
                                    paginationModel={paginationModel}
                                    onPaginationModelChange={setPaginationModel}
                                    pageSizeOptions={[10, 20, 30, 50, 100]}
                                    disableRowSelectionOnClick
                                    localeText={{ noRowsLabel: 'No hay recetas para mostrar' }}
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
                                        {paginatedRows.map((receta) => (
                                            <Card key={receta.id} variant="outlined" sx={{ display: 'flex', flexDirection: 'column', borderRadius: 2 }}>
                                                <CardContent sx={{ flex: 1 }}>
                                                    <Typography variant="h6" sx={{ fontWeight: 700, color: '#1d3b2f', overflowWrap: 'anywhere' }}>
                                                        {receta._nombre}
                                                    </Typography>
                                                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                                                        Fecha: {receta._fecha_registro || 'Sin fecha'}
                                                    </Typography>
                                                    <Typography variant="caption" color="text.secondary">
                                                        ID: {receta.id}
                                                    </Typography>
                                                </CardContent>
                                                <CardActions sx={{ px: 2, pb: 2, pt: 0 }}>
                                                    <Button
                                                        variant="outlined"
                                                        size="small"
                                                        onClick={() => handleOpenModal(receta)}
                                                        startIcon={<RemoveRedEyeIcon />}
                                                    >
                                                        Ver
                                                    </Button>
                                                    <Button
                                                        variant="contained"
                                                        color="error"
                                                        size="small"
                                                        onClick={() => handleOpenDeleteModal(receta.id)}
                                                        startIcon={<DeleteIcon />}
                                                    >
                                                        Borrar
                                                    </Button>
                                                </CardActions>
                                            </Card>
                                        ))}
                                    </Box>
                                ) : (
                                    <Typography color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>
                                        No hay recetas para mostrar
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
