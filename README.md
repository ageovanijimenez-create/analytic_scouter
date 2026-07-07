# Analytic Scouter

Plataforma de scouting de fútbol estilo Jamestown Analytics: estadísticas
avanzadas de jugadores para apoyar decisiones de fichajes.

## Arquitectura

```
analytic_scouter/
├── pipeline/     # Python: descarga y cruza 4 fuentes de datos -> SQLite
│   ├── scrape.py         # orquestador jugadores (FBref + Understat + Sofascore + TM)
│   ├── teams.py          # tabla team_season (FBref + Understat xG/PPDA)
│   ├── fbref_ext.py      # extensión de soccerdata para FBref
│   ├── sofascore.py      # cliente del API no oficial de Sofascore
│   ├── transfermarkt.py  # valor de mercado, contrato, posición detallada
│   └── update.cmd        # actualización automática (tarea programada)
├── data/         # scouter.db (SQLite) + cachés
└── web/          # Next.js: buscador, perfiles, percentiles, comparador, informes
```

## Datos

| Fuente | Qué aporta |
|---|---|
| FBref | Stats básicas: goles, tiros, minutos, tarjetas, faltas, porteros |
| Understat | xG, npxG, xA, xGChain, xGBuildup, pases clave (solo Big 5) |
| Sofascore | ~58 métricas: duelos, regates, big chances, despejes, errores, rating |
| Transfermarkt | Valor de mercado, fin de contrato, posición detallada, pie, altura |

**Importante (julio 2026):** FBref retiró los datos avanzados de Opta de todo
el sitio (tablas vacías incluso en temporadas pasadas); por eso la profundidad
viene de Understat y Sofascore. Cruce entre fuentes por nombre normalizado.

### Cobertura

**17 ligas**: Big 5 + Championship, Segunda División, Serie B, 2. Bundesliga,
Ligue 2, Primeira Liga, Eredivisie, Pro League belga, Süper Lig, MLS, Liga MX
y Saudi Pro League. **4 temporadas**: 2022-23 a 2025-26.

- Liga MX no tiene Sofascore (la parten en Apertura/Clausura).
- MLS va por año natural: `--leagues USA-MLS --seasons 2026`.

### Añadir más ligas

1. FBref: `~/soccerdata/config/league_dict.json` (nombre exacto del índice de
   competiciones de FBref).
2. Sofascore: id de `unique-tournament` en `LEAGUE_IDS` de `pipeline/sofascore.py`.
3. Transfermarkt: código de competición en `LEAGUE_CODES` de `pipeline/transfermarkt.py`.

## Uso

```powershell
# Jugadores (todas las ligas de temporada cruzada)
pipeline\.venv\Scripts\python.exe pipeline\scrape.py --leagues ALL --seasons AUTO

# MLS (año natural)
pipeline\.venv\Scripts\python.exe pipeline\scrape.py --leagues USA-MLS --seasons AUTO

# Equipos
pipeline\.venv\Scripts\python.exe pipeline\teams.py --seasons AUTO

# Web
cd web && npm run dev    # -> http://localhost:3000
```

**Actualización automática**: la tarea programada de Windows
`AnalyticScouterUpdate` ejecuta `pipeline\update.cmd` los martes y viernes a
las 07:00 (log en `data\update.log`).

## Funcionalidades

- **Panel**: totales y líderes (goles, xG/90, asistencias, xA/90).
- **Buscador**: filtros por liga, temporada, posición (grupo y detallada de TM),
  edad, minutos, **valor de mercado máximo**, **fin de contrato antes de fecha**
  y hasta 2 **filtros por percentil** (p. ej. delanteros p80+ en duelos aéreos).
- **Perfil**: radar de percentiles vs. su posición, ~50 percentiles por categoría,
  valor/contrato/pie/altura (TM), contexto del equipo, **jugadores similares**
  (distancia entre perfiles de percentiles), historial y todas las métricas.
- **Equipos**: tabla por liga con Pts, xG, xGA, PPDA, posesión.
- **Comparador**: dos jugadores, radar superpuesto + tabla con percentiles.
- **Shortlists múltiples** con notas, persistidas en SQLite.
- **Informe imprimible** por jugador (Imprimir → Guardar como PDF).

## Aviso legal

Scraping y APIs no oficiales: aceptable para uso personal/interno y prototipos.
Para comercializar el producto a clubes hay que licenciar datos
(StatsPerform/Opta, Hudl/Wyscout, SkillCorner...) o usar una API comercial.
