import { zodResolver } from '@hookform/resolvers/zod';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { DateTime } from 'luxon';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import type { CreateArtistDto, GetArtistDto } from '../api/types';

const schema = z.object({
  name: z.string().min(1, 'Name is required'),
  birthDate: z.string().optional(),
  genre: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

interface ArtistFormProps {
  initial?: GetArtistDto;
  onSubmit: (dto: CreateArtistDto) => void;
  onCancel: () => void;
  loading?: boolean;
}

export function ArtistForm({ initial, onSubmit, onCancel, loading }: ArtistFormProps) {
  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: initial?.name ?? '',
      // Read Date as UTC so the displayed date matches what was stored
      birthDate: initial?.birthDate
        ? (DateTime.fromJSDate(initial.birthDate, { zone: 'utc' }).toISODate() ?? '')
        : '',
      genre: initial?.genre ?? '',
    },
  });

  function onValid(values: FormValues) {
    onSubmit({
      name: values.name,
      // Create a UTC-midnight Date from the YYYY-MM-DD string
      birthDate: values.birthDate
        ? DateTime.fromISO(values.birthDate, { zone: 'utc' }).toJSDate()
        : undefined,
      genre: values.genre || undefined,
    });
  }

  return (
    <Box component="form" onSubmit={handleSubmit(onValid)}>
      <Stack spacing={2} sx={{ pt: 1 }}>
        <TextField
          label="Name"
          {...register('name')}
          error={!!errors.name}
          helperText={errors.name?.message}
          required
          fullWidth
          size="small"
        />

        <TextField
          label="Birth / Formation date"
          type="date"
          {...register('birthDate')}
          fullWidth
          size="small"
          slotProps={{ inputLabel: { shrink: true } }}
        />

        <TextField
          label="Genre"
          {...register('genre')}
          placeholder="e.g. Jazz"
          fullWidth
          size="small"
        />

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
