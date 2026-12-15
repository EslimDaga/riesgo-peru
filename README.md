# Riesgo Perú

A fast map of natural hazards in Peru, built from official open data.

**Live site:** https://www.eslim.xyz/projects/riesgo-peru

![Riesgo Perú showing expected earthquake shaking in Lima, with the place panel and its original reports](docs/images/screenshot.png)

> [!IMPORTANT]
> **This is not an official site.** Riesgo Perú is an independent, personal project. It is not affiliated with, endorsed by or run by CENEPRED, INGEMMET, IGP, SENAMHI, ANA, CISMID-UNI or any other government body.
>
> It is an attempt to make public hazard data easier to find and understand. It does not replace an official risk assessment, and in an emergency you should follow the instructions of the authorities.

## Why

Peru publishes a lot of useful hazard data, but it is spread across several portals, each with its own viewer, formats and vocabulary. Riesgo Perú puts that data on a single map, in plain Spanish, so anyone can look up a place and see which hazards affect it.

The data is not changed. Each layer shows what its producer published, and the [Sources](https://www.eslim.xyz/projects/riesgo-peru/sources) page links every dataset to its original. If the original has an error or a gap, the map has it too.

## What the map shows

- **Earthquakes:** expected shaking, districts by susceptibility, quakes of this year, past quakes since 1471, energy built up off the coast, and geological faults.
- **Seismic risk:** expected damage to houses, block by block, in Lima and Callao, and soil types in Lima, Callao and 58 other cities.
- **Tsunami:** districts by susceptibility.
- **Floods:** river flood susceptibility and critical river points.
- **Landslides:** susceptibility, and recorded mudflows, rockfalls and landslides.
- **Volcanoes:** eruption hazard, and active and potentially active volcanoes.
- **Climate:** frost days per year, yearly rainfall and rain stations.

## Data sources

| Producer                                                      | Data                                                           |
| ------------------------------------------------------------- | -------------------------------------------------------------- |
| [CENEPRED (SIGRID)](https://sigrid.cenepred.gob.pe/sigridv3/) | Earthquake and tsunami susceptibility by district              |
| [INGEMMET](https://geocatmin.ingemmet.gob.pe)                 | Floods, landslides, recorded events, faults, volcanoes, limits |
| [IGP](https://ide.igp.gob.pe)                                 | Earthquake catalogs, seismic hazard, soils, plate coupling     |
| [SENAMHI](https://idesep.senamhi.gob.pe)                      | Frost, rainfall and rain stations                              |
| [ANA](https://geosnirh.ana.gob.pe)                            | Critical river points                                          |
| [CISMID-UNI](https://www.cismid.uni.edu.pe)                   | Building damage and soils in Lima and Callao                   |

The data belongs to its producers. The basemap is © Mapbox and © OpenStreetMap contributors.

## How it works

1. `scripts/extract.ts` downloads each source from the official map services.
2. `scripts/build.ts` normalizes the data and turns it into [PMTiles](https://github.com/protomaps/PMTiles) with [tippecanoe](https://github.com/felt/tippecanoe), plus one summary file per department, province and district.
3. `scripts/publish.ts` uploads what changed to Cloudflare R2, where the site reads it.

A GitHub Actions job in [riesgo-peru-data/updates](https://github.com/riesgo-peru-data/updates) runs these three steps every day at 06:00, Lima time.

The site is a [Next.js](https://nextjs.org) app with React, Tailwind CSS, Zustand and Mapbox GL JS.

## Run it locally

You need Node.js 24 or newer, [pnpm](https://pnpm.io) and a free [Mapbox access token](https://account.mapbox.com/access-tokens/).

```sh
pnpm install
```

Create `.env.local`:

```sh
NEXT_PUBLIC_MAPBOX_TOKEN=your-mapbox-token
NEXT_PUBLIC_TILES_URL=https://hazard-tiles.ragnar-watch.workers.dev
```

`NEXT_PUBLIC_TILES_URL` points the app at the published data, so you can work on the site without building the data yourself. Then:

```sh
pnpm dev
```

### Build the data yourself

You also need `tippecanoe`, `pmtiles` and `unzip` on your `PATH`.

1. Download the SIGRID scenario _Escenarios de riesgo por sismos y peligros asociados, Plan Multisectorial 2026-2028_ as a shapefile from [SIGRID](https://sigrid.cenepred.gob.pe/sigridv3/escenarios) and save it as `data/raw/sigrid/3_shape.zip`.
2. Run:

```sh
pnpm extract --all
pnpm fetch-basemap
pnpm build-tiles
```

3. Remove `NEXT_PUBLIC_TILES_URL` from `.env.local` to use your local data.

## Checks

```sh
pnpm typecheck
pnpm lint
pnpm test
pnpm test:e2e
```

## Contributing

Contributions are welcome, from a typo fix to a new data source.

- **Wrong data?** Open an issue with the place, what the map shows and a link to the official source that says otherwise.
- **New source?** Open an issue first with a link to the official dataset and its license or terms of use.
- **Code?** Open a pull request. Please:
  - keep code, file names and routes in English, and text shown on the site in plain Spanish;
  - run the checks above before you push;
  - write commit messages in the [Conventional Commits](https://www.conventionalcommits.org) style.

Every number on the site must match its official source and link to it. Changes that add data without a verifiable source will not be merged.

## Author

Made by [Eslim Daga](https://www.eslim.xyz).
