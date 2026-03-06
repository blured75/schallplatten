-- Create enum type for record types (only if it doesn't exist)
DO $$ BEGIN
  CREATE TYPE record_type AS ENUM ('VINYL', 'CD');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Create artists table
CREATE TABLE IF NOT EXISTS artists (
  id VARCHAR(255) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  birth_date DATE,
  genre VARCHAR(255),
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE(name, birth_date)
);

-- Create records table
CREATE TABLE IF NOT EXISTS records (
  id VARCHAR(255) PRIMARY KEY,
  title VARCHAR(500) NOT NULL,
  date TIMESTAMP,
  label VARCHAR(255),
  ref_label VARCHAR(255),
  record_type record_type NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Create junction table for many-to-many relationship between records and artists
CREATE TABLE IF NOT EXISTS record_artists (
  record_id VARCHAR(255) NOT NULL REFERENCES records(id) ON DELETE CASCADE,
  artist_id VARCHAR(255) NOT NULL REFERENCES artists(id) ON DELETE CASCADE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  PRIMARY KEY (record_id, artist_id)
);

-- Create index on title for faster searches
CREATE INDEX IF NOT EXISTS idx_records_title ON records(title);

-- Create index on date for sorting
CREATE INDEX IF NOT EXISTS idx_records_date ON records(date);

-- Create index on artist name for faster searches
CREATE INDEX IF NOT EXISTS idx_artists_name ON artists(name);

-- Create indexes on junction table for faster joins
CREATE INDEX IF NOT EXISTS idx_record_artists_record_id ON record_artists(record_id);
CREATE INDEX IF NOT EXISTS idx_record_artists_artist_id ON record_artists(artist_id);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CLOCK_TIMESTAMP();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for records updated_at
CREATE OR REPLACE TRIGGER update_records_updated_at
  BEFORE UPDATE ON records
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Create trigger for artists updated_at
CREATE OR REPLACE TRIGGER update_artists_updated_at
  BEFORE UPDATE ON artists
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
