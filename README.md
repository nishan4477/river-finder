# River Finder API

API server that extracts rivers from an OpenStreetMap `.osm.pbf` file, stores them in MongoDB, and exposes a `GET /api/rivers` endpoint to query rivers near a given latitude/longitude.

## Prerequisites

- Node.js 18+ and npm
- MongoDB Atlas cluster or local MongoDB instance
- [`osmium-tool`](https://osmcode.org/osmium-tool/) available on your shell `PATH` (used by the extraction script)
- A planet/region `.osm.pbf` file downloaded from [Geofabrik](https://download.geofabrik.de/) or another OSM mirror

## Setup

1. **Clone and install dependencies**
   ```bash
   git clone <repo-url> river-finder
   cd river-finder
   npm install
   ```

2. **Provide the OSM PBF file**

   Download the desired `.osm.pbf` file (e.g. `nepal-251202.osm.pbf`) and place it *next to* this repository (one directory up).  
   ```
   /path/to/projects/
   ├── nepal-251202.osm.pbf      # downloaded OSM file
   └── river-finder/             # this repo
   ```

   The extraction script defaults to `../nepal-251202.osm.pbf`. If you use another file or location, pass the path when running the script (see below).

3. **Configure MongoDB**

   Create a `.env` file in the repo root with your MongoDB connection string:
   ```env
   MONGODB_URI="mongodb+srv://<user>:<pass>@<cluster>/<db>?retryWrites=true&w=majority"
   PORT=3000
   ```

4. **Extract rivers from the PBF**

   ```bash
   npm run extract:river                 # uses ../nepal-251202.osm.pbf by default
   # or supply a custom file path
   npm run extract:river -- /custom/path/region.osm.pbf
   ```

   This creates `data/rivers.geojson`, containing only river features.

5. **Ensure the MongoDB collection/indexes**
   ```bash
   npm run db:ensure-rivers
   ```

6. **Import rivers into MongoDB**
   ```bash
   npm run import:river
   ```

7. **Run the API server**
   ```bash
   npm start
   ```

## API Usage

### `GET /api/rivers`

Query rivers near a location.

| Query Param | Type   | Required | Description                                |
|-------------|--------|----------|--------------------------------------------|
| `lat`       | number | Yes      | Latitude (-90 to 90)                       |
| `lng`       | number | Yes      | Longitude (-180 to 180)                    |
| `radius`    | number | No       | Search radius in kilometers (default 10, max 500) |

Example:
```bash
curl "http://localhost:3000/api/rivers?lat=27.718&lng=85.360&radius=15"
```

Response:
```json
{
  "status": true,
  "data": {
    "items": [
      {
        "_id": "64f...",
        "name": "Bagmati River",
        "lengthKm": 22.7,
        "distanceKm": 1.3,
        "...": "..."
      }
    ],
    "count": 5
  },
  "message": "Success"
}
```

If invalid coordinates are provided, the API returns:
```json
{
  "status": false,
  "data": null,
  "message": "\"lat\" must be greater than or equal to -90",
  "error": "Invalid coordinates provided"
}
```

## Useful Scripts

| Command                  | Description                                                 |
|--------------------------|-------------------------------------------------------------|
| `npm run extract:river`  | Filter rivers from the `.osm.pbf` into `data/rivers.geojson` |
| `npm run db:ensure-rivers` | Create the `rivers` collection and indexes in MongoDB       |
| `npm run import:river`   | Import/sync rivers from GeoJSON into MongoDB                |
| `npm start`              | Launch the Express server                                   |

Ensure the PBF file exists in the expected location and MongoDB credentials are valid before running the scripts.
