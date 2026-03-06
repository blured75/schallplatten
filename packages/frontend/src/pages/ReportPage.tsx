import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import DeleteIcon from '@mui/icons-material/Delete';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Collapse from '@mui/material/Collapse';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { useEffect, useState } from 'react';
import { artistsApi, recordsApi } from '../api/client';
import type { CreateRecordDto, GetArtistDto, GetRecordDto } from '../api/types';
import { Modal } from '../components/Modal';
import { RecordForm } from '../components/RecordForm';

/* ── Types ─────────────────────────────────────────────────────────────────── */

type GroupDimension = 'artist' | 'genre' | 'type';

interface GroupNode {
  key: string;
  count: number;
  records: GetRecordDto[];   // full list at this node (including duplicates via multi-artist)
  children?: GroupNode[];
}

/* ── Grouping logic ─────────────────────────────────────────────────────────── */

function getKeys(record: GetRecordDto, dim: GroupDimension): string[] {
  switch (dim) {
    case 'type':
      return [record.type];
    case 'artist':
      return record.artists && record.artists.length > 0
        ? record.artists.map((a) => a.name)
        : ['(No artist)'];
    case 'genre': {
      const genres = record.artists
        ?.map((a) => a.genre ?? '(No genre)')
        .filter((v, i, arr) => arr.indexOf(v) === i);
      return genres && genres.length > 0 ? genres : ['(No genre)'];
    }
    default:
      return ['(Unknown)'];
  }
}

function buildGroups(records: GetRecordDto[], dimensions: GroupDimension[]): GroupNode[] {
  if (dimensions.length === 0) return [];
  const [dim, ...rest] = dimensions;

  const map = new Map<string, GetRecordDto[]>();
  for (const record of records) {
    for (const key of getKeys(record, dim)) {
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(record);
    }
  }

  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, recs]) => ({
      key,
      count: recs.length,
      records: recs,
      children: rest.length > 0 ? buildGroups(recs, rest) : undefined,
    }));
}

/* ── Constants ──────────────────────────────────────────────────────────────── */

const DIM_LABELS: Record<GroupDimension, string> = {
  artist: 'Artist',
  genre: 'Genre',
  type: 'Type',
};

const DIM_COLORS: Record<GroupDimension, 'primary' | 'secondary' | 'success'> = {
  artist: 'primary',
  genre: 'secondary',
  type: 'success',
};

// Background shading per depth level
const DEPTH_BG = ['#f0f4ff', '#f5f0ff', '#f0fff5', '#fff8f0'];

/* ── Recursive group rows (rendered inside a TableBody) ──────────────────────── */

interface GroupRowsProps {
  nodes: GroupNode[];
  dimensions: GroupDimension[];
  depth: number;
  onEditRecord: (r: GetRecordDto) => void;
  onDeleteRecord: (id: number) => void;
}

function GroupRows({ nodes, dimensions, depth, onEditRecord, onDeleteRecord }: GroupRowsProps) {
  const [open, setOpen] = useState<Record<string, boolean>>({});

  function toggle(key: string) {
    setOpen((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  const dim = dimensions[depth];
  const isLeaf = depth === dimensions.length - 1;
  const bg = DEPTH_BG[depth] ?? DEPTH_BG[DEPTH_BG.length - 1];
  const indent = depth * 24; // px

  return (
    <>
      {nodes.map((node) => {
        const isOpen = open[node.key] ?? false;
        return (
          <>
            {/* ── Group header row ── */}
            <TableRow
              key={`header-${depth}-${node.key}`}
              sx={{ backgroundColor: bg, cursor: 'pointer', '&:hover': { filter: 'brightness(0.97)' } }}
              onClick={() => toggle(node.key)}
            >
              <TableCell sx={{ pl: `${16 + indent}px`, py: 0.75 }}>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Box sx={{ color: 'text.secondary', display: 'flex' }}>
                    {isOpen ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
                  </Box>
                  <Chip
                    label={DIM_LABELS[dim]}
                    size="small"
                    color={DIM_COLORS[dim]}
                    variant="outlined"
                    sx={{ fontSize: '0.65rem', height: 20 }}
                  />
                  <Typography variant="body2" fontWeight={600}>
                    {node.key}
                  </Typography>
                </Stack>
              </TableCell>
              <TableCell />
              <TableCell />
              <TableCell />
              <TableCell align="right" sx={{ pr: 2, py: 0.75 }}>
                <Chip label={node.count} size="small" sx={{ fontWeight: 700, minWidth: 32 }} />
              </TableCell>
            </TableRow>

            {/* ── Children: sub-groups or leaf album rows ── */}
            <TableRow key={`collapse-${depth}-${node.key}`} sx={{ p: 0 }}>
              <TableCell colSpan={5} sx={{ p: 0, border: 0 }}>
                <Collapse in={isOpen} unmountOnExit>
                  <Table size="small" sx={{ tableLayout: 'fixed', width: '100%' }}>
                    <TableBody>
                      {isLeaf
                        ? node.records.map((r) => (
                            <TableRow
                              key={`record-${depth}-${node.key}-${r.id}`}
                              hover
                              sx={{ backgroundColor: '#fff', cursor: 'pointer' }}
                              onDoubleClick={() => onEditRecord(r)}
                            >
                              <TableCell sx={{ pl: `${16 + indent + 24}px`, width: '40%' }}>
                                <Typography variant="body2">{r.title}</Typography>
                              </TableCell>
                              <TableCell sx={{ width: '15%' }}>
                                <Chip
                                  label={r.type}
                                  size="small"
                                  variant="outlined"
                                  color={r.type === 'VINYL' ? 'primary' : 'default'}
                                  sx={{ fontSize: '0.7rem' }}
                                />
                              </TableCell>
                              <TableCell sx={{ width: '30%' }}>
                                <Typography variant="body2" color="text.secondary">
                                  {r.artists?.map((a) => a.name).join(', ') || '—'}
                                </Typography>
                              </TableCell>
                              <TableCell sx={{ width: '15%' }}>
                                <Typography variant="body2" color="text.secondary">
                                  {r.label ?? '—'}
                                </Typography>
                              </TableCell>
                              <TableCell sx={{ width: '5%' }} align="right">
                                <Tooltip title="Delete">
                                  <IconButton
                                    size="small"
                                    color="error"
                                    onClick={(e) => { e.stopPropagation(); onDeleteRecord(r.id); }}
                                  >
                                    <DeleteIcon fontSize="small" />
                                  </IconButton>
                                </Tooltip>
                              </TableCell>
                            </TableRow>
                          ))
                        : <GroupRows nodes={node.children!} dimensions={dimensions} depth={depth + 1} onEditRecord={onEditRecord} onDeleteRecord={onDeleteRecord} />
                      }
                    </TableBody>
                  </Table>
                </Collapse>
              </TableCell>
            </TableRow>
          </>
        );
      })}
    </>
  );
}

/* ── Main page ─────────────────────────────────────────────────────────────── */

const DEFAULT_ORDER: GroupDimension[] = ['artist', 'genre', 'type'];

export function ReportPage() {
  const [records, setRecords] = useState<GetRecordDto[]>([]);
  const [artists, setArtists] = useState<GetArtistDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<GroupDimension[]>(DEFAULT_ORDER);
  const [editing, setEditing] = useState<GetRecordDto | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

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
    if (!editing) return;
    setSaving(true);
    try {
      await recordsApi.update(editing.id, dto);
      closeForm();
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
      const [r, a] = await Promise.all([recordsApi.list(), artistsApi.list()]);
      setRecords(r);
      setArtists(a);
    } catch (e) {
      alert(`Error: ${e}`);
    }
  }

  function openEdit(r: GetRecordDto) { setEditing(r); setShowForm(true); }
  function closeForm() { setShowForm(false); setEditing(null); }

  function moveUp(index: number) {
    if (index === 0) return;
    setOrder((prev) => {
      const next = [...prev];
      [next[index - 1], next[index]] = [next[index], next[index - 1]];
      return next;
    });
  }

  function moveDown(index: number) {
    if (index === order.length - 1) return;
    setOrder((prev) => {
      const next = [...prev];
      [next[index], next[index + 1]] = [next[index + 1], next[index]];
      return next;
    });
  }

  const groups = buildGroups(records, order);

  return (
    <Box>
      <Typography variant="h5" fontWeight={700} sx={{ mb: 3 }}>
        Report
      </Typography>

      {/* ── Group order configurator ── */}
      <Paper variant="outlined" sx={{ p: 2, mb: 3 }}>
        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1.5 }}>
          Grouping order (first → last)
        </Typography>
        <Stack spacing={1}>
          {order.map((dim, index) => (
            <Stack key={dim} direction="row" alignItems="center" spacing={1}>
              <Typography variant="body2" color="text.secondary" sx={{ width: 24, textAlign: 'right' }}>
                {index + 1}.
              </Typography>
              <Chip
                label={DIM_LABELS[dim]}
                color={DIM_COLORS[dim]}
                sx={{ fontWeight: 600, minWidth: 80 }}
              />
              <Tooltip title="Move up">
                <span>
                  <IconButton size="small" onClick={() => moveUp(index)} disabled={index === 0}>
                    <ArrowUpwardIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
              <Tooltip title="Move down">
                <span>
                  <IconButton size="small" onClick={() => moveDown(index)} disabled={index === order.length - 1}>
                    <ArrowDownwardIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
            </Stack>
          ))}
        </Stack>
      </Paper>

      {/* ── Results ── */}
      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      )}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      {!loading && !error && (
        <>
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
            <Typography variant="subtitle2" color="text.secondary">
              Grouped by: {order.map((d) => DIM_LABELS[d]).join(' → ')}
            </Typography>
            <Chip label={`${records.length} records total`} size="small" variant="outlined" />
          </Stack>

          <TableContainer component={Paper} variant="outlined">
            <Table size="small" sx={{ tableLayout: 'fixed' }}>
              <TableHead>
                <TableRow sx={{ backgroundColor: 'grey.100' }}>
                  <TableCell sx={{ width: '40%', fontWeight: 700 }}>Album</TableCell>
                  <TableCell sx={{ width: '15%', fontWeight: 700 }}>Type</TableCell>
                  <TableCell sx={{ width: '30%', fontWeight: 700 }}>Artists</TableCell>
                  <TableCell sx={{ width: '10%', fontWeight: 700 }}>Label</TableCell>
                  <TableCell sx={{ width: '5%', fontWeight: 700 }} align="right">#</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {groups.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                      No records found.
                    </TableCell>
                  </TableRow>
                ) : (
                  <GroupRows nodes={groups} dimensions={order} depth={0} onEditRecord={openEdit} onDeleteRecord={handleDelete} />
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </>
      )}

      {showForm && editing && (
        <Modal title="Edit record" onClose={closeForm}>
          <RecordForm
            initial={editing}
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
