#!/usr/bin/env bash
set -euo pipefail

# Default locations
INPUT_FILE="${1:-../nepal-251202.osm.pbf}"
OUTPUT_DIR="data"
OUTPUT_FILE="${OUTPUT_DIR}/rivers.geojson"
FILTERED_FILE="${OUTPUT_DIR}/rivers-filtered.osm.pbf"

if [ ! -f "$INPUT_FILE" ]; then
  echo "Input file not found: $INPUT_FILE" >&2
  exit 1
fi

mkdir -p "$OUTPUT_DIR"

# Filter only waterways tagged as river and emit GeoJSON
osmium tags-filter "$INPUT_FILE" \
  w/waterway=river \
  -o "$FILTERED_FILE" --overwrite

osmium export "$FILTERED_FILE" \
  --geometry-types linestring \
  -u type_id \
  -f geojson \
  -o "$OUTPUT_FILE" \
  --overwrite

rm -f "$FILTERED_FILE"

echo "River GeoJSON written to $OUTPUT_FILE"
