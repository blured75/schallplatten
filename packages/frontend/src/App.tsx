import AlbumIcon from '@mui/icons-material/Album';
import AssessmentIcon from '@mui/icons-material/Assessment';
import PeopleIcon from '@mui/icons-material/People';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { ArtistsPage } from './pages/ArtistsPage';
import { RecordsPage } from './pages/RecordsPage';
import { ReportPage } from './pages/ReportPage';

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();

  const tab = location.pathname.startsWith('/artists')
    ? '/artists'
    : location.pathname.startsWith('/report')
    ? '/report'
    : '/records';

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <AppBar position="sticky">
        <Toolbar>
          <Typography variant="h6" sx={{ fontWeight: 700, mr: 4 }}>
            🎵 Schallplatten
          </Typography>
          <Tabs
            value={tab}
            onChange={(_, v) => navigate(v)}
            textColor="inherit"
            indicatorColor="secondary"
            sx={{
              '& .MuiTab-root': { color: 'rgba(255,255,255,0.7)' },
              '& .Mui-selected': { color: '#fff' },
            }}
          >
            <Tab icon={<AlbumIcon fontSize="small" />} iconPosition="start" label="Records" value="/records" />
            <Tab icon={<PeopleIcon fontSize="small" />} iconPosition="start" label="Artists" value="/artists" />
            <Tab icon={<AssessmentIcon fontSize="small" />} iconPosition="start" label="Report" value="/report" />
          </Tabs>
        </Toolbar>
      </AppBar>

      <Container maxWidth="lg" sx={{ py: 3, flex: 1 }}>
        <Routes>
          <Route path="/" element={<Navigate to="/records" replace />} />
          <Route path="/records" element={<RecordsPage />} />
          <Route path="/artists" element={<ArtistsPage />} />
          <Route path="/report" element={<ReportPage />} />
        </Routes>
      </Container>
    </Box>
  );
}
