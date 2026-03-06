import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import SearchIcon from '@mui/icons-material/Search';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { useEffect, useState } from 'react';
import { DateTime } from 'luxon';
import { artistsApi } from '../api/client';
import type { CreateArtistDto, GetArtistDto } from '../api/types';
import { ArtistForm } from '../components/ArtistForm';
import { Modal } from '../components/Modal';

export function ArtistsPage() {
  const [artists, setArtists] = useState<GetArtistDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<GetArtistDto | null>(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  async function load() {
    try {
      setLoading(true);
      // THERE
      const data = await artistsApi.list();
      setArtists(data);
      setError(null);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleSubmit(dto: CreateArtistDto) {
    setSaving(true);
    try {
      if (editing) {
        const updated = await artistsApi.update(editing.id, dto);
        setArtists((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      } else {
        const created = await artistsApi.create(dto);
        setArtists((prev) => [...prev, created]);
      }
      closeForm();
    } catch (e) {
      alert(`Error: ${e}`);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm('Delete this artist?')) return;
    try {
      await artistsApi.delete(id);
      setArtists((prev) => prev.filter((a) => a.id !== id));
    } catch (e) {
      alert(`Error: ${e}`);
    }
  }

  function openAdd() { setEditing(null); setShowForm(true); }
  function openEdit(a: GetArtistDto) { setEditing(a); setShowForm(true); }
  function closeForm() { setShowForm(false); setEditing(null); }

  const filtered = artists.filter((a) =>
    a.name.toLowerCase().includes(search.toLowerCase()) ||
    a.genre?.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Typography variant="h5" fontWeight={700}>Artists</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openAdd}>
          Add artist
        </Button>
      </Box>

      <TextField
        fullWidth
        size="small"
        placeholder="Search by name or genre…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        sx={{ mb: 3 }}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          },
        }}
      />

      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      )}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {!loading && !error && filtered.length === 0 && (
        <Typography color="text.secondary" align="center" sx={{ py: 6 }}>No artists found.</Typography>
      )}

      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell><strong>Name</strong></TableCell>
              <TableCell><strong>Genre</strong></TableCell>
              <TableCell><strong>Birth date</strong></TableCell>
              <TableCell align="right"><strong>Actions</strong></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.map((a) => (
              <TableRow key={a.id} hover>
                <TableCell>{a.name}</TableCell>
                <TableCell>{a.genre ?? '—'}</TableCell>
                <TableCell>{a.birthDate ? DateTime.fromJSDate(a.birthDate, { zone: 'utc' }).toISODate() : '—'}</TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                  <Tooltip title="Edit">
                    <IconButton aria-label="Edit" size="small" onClick={() => openEdit(a)}>
                      <EditIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Delete">
                    <IconButton aria-label="Delete" size="small" color="error" onClick={() => handleDelete(a.id)}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {showForm && (
        <Modal title={editing ? 'Edit artist' : 'Add artist'} onClose={closeForm}>
          <ArtistForm
            initial={editing ?? undefined}
            onSubmit={handleSubmit}
            onCancel={closeForm}
            loading={saving}
          />
        </Modal>
      )}
    </Box>
  );
}
