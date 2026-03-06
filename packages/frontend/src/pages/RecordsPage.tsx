import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import SearchIcon from '@mui/icons-material/Search';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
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
import { artistsApi, recordsApi } from '../api/client';
import type { CreateRecordDto, GetArtistDto, GetRecordDto } from '../api/types';
import { Modal } from '../components/Modal';
import { RecordForm } from '../components/RecordForm';

export function RecordsPage() {
  const [records, setRecords] = useState<GetRecordDto[]>([]);
  const [artists, setArtists] = useState<GetArtistDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<GetRecordDto | null>(null);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  async function load() {
    try {
      setLoading(true);
      const [r, a] = await Promise.all([recordsApi.list(), artistsApi.list()]);
      setRecords(r);
      setArtists(a);
      setError(null);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleSubmit(dto: CreateRecordDto) {
    setSaving(true);
    try {
      if (editing) {
        await recordsApi.update(editing.id, dto);
      } else {
        await recordsApi.create(dto);
      }
      closeForm();
      // Reload both records and artists so any inline-created artists are reflected
      const [r, a] = await Promise.all([recordsApi.list(), artistsApi.list()]);
      setRecords(r);
      setArtists(a);
    } catch (e) {
      alert(`Error: ${e}`);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm('Delete this record?')) return;
    try {
      await recordsApi.delete(id);
      setRecords((prev) => prev.filter((r) => r.id !== id));
    } catch (e) {
      alert(`Error: ${e}`);
    }
  }

  function openAdd() { setEditing(null); setShowForm(true); }
  function openEdit(r: GetRecordDto) { setEditing(r); setShowForm(true); }
  function closeForm() { setShowForm(false); setEditing(null); }

  const filtered = records.filter((r) =>
    r.title.toLowerCase().includes(search.toLowerCase()) ||
    r.artists?.some((a) => a.name.toLowerCase().includes(search.toLowerCase())),
  );

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Typography variant="h5" fontWeight={700}>Records</Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openAdd}>
          Add record
        </Button>
      </Box>

      <TextField
        fullWidth
        size="small"
        placeholder="Search by title or artist…"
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
        <Typography color="text.secondary" align="center" sx={{ py: 6 }}>No records found.</Typography>
      )}

      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell><strong>Title</strong></TableCell>
              <TableCell><strong>Type</strong></TableCell>
              <TableCell><strong>Artists</strong></TableCell>
              <TableCell><strong>Label</strong></TableCell>
              <TableCell><strong>Date</strong></TableCell>
              <TableCell align="right"><strong>Actions</strong></TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filtered.map((r) => (
              <TableRow key={r.id} hover>
                <TableCell>{r.title}</TableCell>
                <TableCell>
                  <Chip
                    label={r.type.charAt(0) + r.type.slice(1).toLowerCase()}
                    size="small"
                  />
                </TableCell>
                <TableCell>{r.artists && r.artists.length > 0 ? r.artists.map((a) => a.name).join(', ') : '—'}</TableCell>
                <TableCell>{r.label ?? '—'}</TableCell>
                <TableCell>{r.date ? DateTime.fromJSDate(r.date, { zone: 'utc' }).toISODate() : '—'}</TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                  <Tooltip title="Edit">
                    <IconButton aria-label="Edit" size="small" onClick={() => openEdit(r)}>
                      <EditIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Delete">
                    <IconButton aria-label="Delete" size="small" color="error" onClick={() => handleDelete(r.id)}>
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
        <Modal title={editing ? 'Edit record' : 'Add record'} onClose={closeForm}>
          <RecordForm
            initial={editing ?? undefined}
            artists={artists}
            onSubmit={handleSubmit}
            onCancel={closeForm}
            loading={saving}
          />
        </Modal>
      )}
    </Box>
  );
}
