import AddIcon from '@mui/icons-material/Add';
import { zodResolver } from '@hookform/resolvers/zod';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Collapse from '@mui/material/Collapse';
import FormControl from '@mui/material/FormControl';
import FormHelperText from '@mui/material/FormHelperText';
import FormLabel from '@mui/material/FormLabel';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Paper from '@mui/material/Paper';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { DateTime } from 'luxon';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';
import { artistsApi } from '../api/client';
import type { CreateRecordDto, GetArtistDto, GetRecordDto, RecordType } from '../api/types';

const schema = z.object({
  title: z.string().min(1, 'Title is required'),
  type: z.string().min(1, 'Type is required'),
  date: z.string().optional(),
  label: z.string().optional(),
  refLabel: z.string().optional(),
  showNewArtist: z.boolean(),
  newArtistName: z.string().optional(),
  newArtistGenre: z.string().optional(),
  newArtistBirthDate: z.string().optional(),
}).superRefine((data, ctx) => {
  if (data.showNewArtist && !data.newArtistName?.trim()) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Artist name is required', path: ['newArtistName'] });
  }
});

type FormValues = z.infer<typeof schema>;

interface RecordFormProps {
  initial?: GetRecordDto;
  artists: GetArtistDto[];
  onSubmit: (dto: CreateRecordDto) => void;
  onCancel: () => void;
  loading?: boolean;
}

const RECORD_TYPES = ['VINYL', 'CD'];

export function RecordForm({ initial, artists: initialArtists, onSubmit, onCancel, loading }: RecordFormProps) {
  const [artists, setArtists] = useState<GetArtistDto[]>(initialArtists);
  const [selectedArtists, setSelectedArtists] = useState<GetArtistDto[]>(
    initial?.artists ?? [],
  );

  const { register, handleSubmit, watch, setValue, control, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: initial?.title ?? '',
      type: initial?.type ?? 'VINYL',
      date: initial?.date
        ? (DateTime.fromJSDate(initial.date, { zone: 'utc' }).toISODate() ?? '')
        : '',
      label: initial?.label ?? '',
      refLabel: initial?.refLabel ?? '',
      showNewArtist: false,
      newArtistName: '',
      newArtistGenre: '',
      newArtistBirthDate: '',
    },
  });

  const showNewArtist = watch('showNewArtist');

  function handleToggleNewArtist() {
    if (showNewArtist) {
      setValue('showNewArtist', false);
      setValue('newArtistName', '');
      setValue('newArtistGenre', '');
      setValue('newArtistBirthDate', '');
    } else {
      setValue('showNewArtist', true);
    }
  }

  async function onValid(values: FormValues) {
    let extraArtistId: number | undefined;

    if (values.showNewArtist && values.newArtistName?.trim()) {
      try {
        const created = await artistsApi.create({
          name: values.newArtistName.trim(),
          genre: values.newArtistGenre?.trim() || undefined,
          birthDate: values.newArtistBirthDate
            ? DateTime.fromISO(values.newArtistBirthDate, { zone: 'utc' }).toJSDate()
            : undefined,
        });
        setArtists((prev) => [...prev, created]);
        setSelectedArtists((prev) => [...prev, created]);
        extraArtistId = created.id;
      } catch (err) {
        alert(`Error creating artist: ${err}`);
        return;
      }
    }

    const artistIds = [
      ...selectedArtists.map((a) => a.id),
      ...(extraArtistId !== undefined ? [extraArtistId] : []),
    ];

    onSubmit({
      title: values.title,
      type: values.type as RecordType,
      date: values.date
        ? DateTime.fromISO(values.date, { zone: 'utc' }).toJSDate()
        : undefined,
      label: values.label || undefined,
      refLabel: values.refLabel || undefined,
      artistIds: artistIds.length ? artistIds : undefined,
    });
  }

  return (
    <Box component="form" onSubmit={handleSubmit(onValid)}>
      <Stack spacing={2} sx={{ pt: 1 }}>
        <TextField
          label="Title"
          {...register('title')}
          error={!!errors.title}
          helperText={errors.title?.message}
          required
          fullWidth
          size="small"
        />

        <FormControl fullWidth size="small" required error={!!errors.type}>
          <InputLabel>Type</InputLabel>
          <Controller
            name="type"
            control={control}
            render={({ field }) => (
              <Select label="Type" {...field}>
                {RECORD_TYPES.map((t) => (
                  <MenuItem key={t} value={t}>
                    {t.charAt(0) + t.slice(1).toLowerCase()}
                  </MenuItem>
                ))}
              </Select>
            )}
          />
          {errors.type && <FormHelperText>{errors.type.message}</FormHelperText>}
        </FormControl>

        <TextField
          label="Release date"
          type="date"
          {...register('date')}
          fullWidth
          size="small"
          slotProps={{ inputLabel: { shrink: true } }}
        />

        <TextField
          label="Label"
          {...register('label')}
          fullWidth
          size="small"
        />

        <TextField
          label="Ref / Catalogue #"
          {...register('refLabel')}
          fullWidth
          size="small"
        />

        <FormControl component="fieldset">
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <FormLabel component="legend">Artists</FormLabel>
            <Button
              size="small"
              startIcon={<AddIcon />}
              onClick={handleToggleNewArtist}
              disabled={loading}
            >
              New artist
            </Button>
          </Stack>

          <Autocomplete
            multiple
            options={artists}
            value={selectedArtists}
            onChange={(_, value) => setSelectedArtists(value)}
            getOptionLabel={(o) => o.name}
            isOptionEqualToValue={(o, v) => o.id === v.id}
            filterSelectedOptions
            size="small"
            sx={{ mt: 1 }}
            renderTags={(value, getTagProps) =>
              value.map((option, index) => (
                <Chip
                  label={option.name}
                  size="small"
                  {...getTagProps({ index })}
                  key={option.id}
                />
              ))
            }
            renderInput={(params) => (
              <TextField
                {...params}
                placeholder={selectedArtists.length === 0 ? 'Search artists…' : ''}
                size="small"
              />
            )}
          />

          {/* Inline artist fields — NOT a nested <form> */}
          <Collapse in={showNewArtist} unmountOnExit>
            <Paper variant="outlined" sx={{ p: 1.5, mt: 1, mb: 1 }}>
              <Typography variant="caption" color="text.secondary" sx={{ mb: 1.5, display: 'block' }}>
                New artist — will be created and linked when you click Save
              </Typography>
              <Stack spacing={1.5}>
                <TextField
                  label="Name"
                  {...register('newArtistName')}
                  error={!!errors.newArtistName}
                  helperText={errors.newArtistName?.message}
                  required={showNewArtist}
                  fullWidth
                  size="small"
                />
                <TextField
                  label="Genre"
                  {...register('newArtistGenre')}
                  fullWidth
                  size="small"
                />
                <TextField
                  label="Birth / Formation date"
                  type="date"
                  {...register('newArtistBirthDate')}
                  fullWidth
                  size="small"
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Stack>
            </Paper>
          </Collapse>

          {artists.length === 0 && !showNewArtist && (
            <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>
              No artists yet — click "New artist" above.
            </Typography>
          )}
        </FormControl>

        <Stack direction="row" justifyContent="flex-end" spacing={1} sx={{ pt: 1 }}>
          <Button variant="outlined" onClick={onCancel} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={loading}>
            {loading ? 'Saving…' : 'Save'}
          </Button>
        </Stack>
      </Stack>
    </Box>
  );
}
