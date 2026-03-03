from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional, List
from datetime import timedelta, datetime, timezone
from pydantic import BaseModel
import os

import models, schemas
from database import engine, get_db
from auth import (
    hash_password, verify_password,
    create_access_token, get_current_user,
    ACCESS_TOKEN_EXPIRE_MIN,
)

models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="⚡ IronLog API", version="5.0.0")

# ── CORS: dev (localhost) + prod (Vercel) ─────────────────────────────────────
_frontend = os.getenv("FRONTEND_URL", "")
ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    *([_frontend] if _frontend else []),
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Seed ──────────────────────────────────────────────────────────────────────
EJERCICIOS_SEED = [
    ("Press Banca","push","compuesto"),("Press Inclinado","push","compuesto"),
    ("Press Militar","push","compuesto"),("Aperturas con Mancuernas","push","aislado"),
    ("Fondos en Paralelas","push","compuesto"),("Extensiones de Tríceps","push","aislado"),
    ("Jalón al Pecho","pull","compuesto"),("Remo con Barra","pull","compuesto"),
    ("Dominadas","pull","compuesto"),("Curl de Bíceps","pull","aislado"),
    ("Remo con Mancuerna","pull","compuesto"),("Face Pull","pull","aislado"),
    ("Sentadilla","legs","compuesto"),("Prensa de Piernas","legs","compuesto"),
    ("Peso Muerto Rumano","legs","compuesto"),("Extensión de Cuádriceps","legs","aislado"),
    ("Curl de Isquiotibiales","legs","aislado"),("Elevación de Pantorrillas","legs","aislado"),
    ("Curl con Barra","arms","aislado"),("Curl Martillo","arms","aislado"),
    ("Press Francés","arms","aislado"),("Patada de Tríceps","arms","aislado"),
    ("Curl Concentrado","arms","aislado"),("Fondos en Banco","arms","compuesto"),
    ("Peso Muerto","back","compuesto"),("Remo en Polea Baja","back","compuesto"),
    ("Pull Over","back","aislado"),("Encogimientos de Hombros","back","aislado"),
    ("Remo al Mentón","back","compuesto"),("Hiperextensiones","back","aislado"),
    ("Plancha","core","compuesto"),("Crunch Abdominal","core","aislado"),
    ("Elevación de Piernas","core","aislado"),("Rueda Abdominal","core","compuesto"),
    ("Plancha Lateral","core","aislado"),("Crunch en Polea","core","aislado"),
]

@app.on_event("startup")
def seed():
    db = next(get_db())
    if db.query(models.Ejercicio).count() == 0:
        for nombre, grupo, tipo in EJERCICIOS_SEED:
            db.add(models.Ejercicio(
                nombre_ejercicio=nombre,
                grupo_muscular=models.GrupoMuscular(grupo),
                tipo_movimiento=models.TipoMovimiento(tipo),
            ))
        db.commit()

# ── AUTH ──────────────────────────────────────────────────────────────────────
@app.post("/auth/register", response_model=schemas.TokenResponse, status_code=201, tags=["Auth"])
def register(data: schemas.RegisterRequest, db: Session = Depends(get_db)):
    if db.query(models.Usuario).filter(models.Usuario.email == data.email).first():
        raise HTTPException(409, "El email ya está registrado.")
    u = models.Usuario(
        nombre=data.nombre, email=data.email,
        password_hash=hash_password(data.password),
        objetivo_fisico=data.objetivo_fisico,
        nivel_experiencia=data.nivel_experiencia,
    )
    db.add(u); db.commit(); db.refresh(u)
    token = create_access_token({"sub": str(u.id)}, timedelta(minutes=ACCESS_TOKEN_EXPIRE_MIN))
    return {"access_token": token, "token_type": "bearer", "usuario": u}

@app.post("/auth/login", response_model=schemas.TokenResponse, tags=["Auth"])
def login(data: schemas.LoginRequest, db: Session = Depends(get_db)):
    u = db.query(models.Usuario).filter(models.Usuario.email == data.email).first()
    if not u or not verify_password(data.password, u.password_hash):
        raise HTTPException(401, "Email o contraseña incorrectos.")
    token = create_access_token({"sub": str(u.id)}, timedelta(minutes=ACCESS_TOKEN_EXPIRE_MIN))
    return {"access_token": token, "token_type": "bearer", "usuario": u}

@app.get("/auth/me", response_model=schemas.UsuarioResponse, tags=["Auth"])
def me(current_user=Depends(get_current_user)):
    return current_user

# ── USUARIOS ──────────────────────────────────────────────────────────────────
@app.get("/usuarios/me", response_model=schemas.UsuarioResponse, tags=["Usuarios"])
def get_me(current_user=Depends(get_current_user)):
    return current_user

@app.patch("/usuarios/me", response_model=schemas.UsuarioResponse, tags=["Usuarios"])
def update_me(data: schemas.UsuarioUpdate, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    for f, v in data.model_dump(exclude_none=True).items():
        setattr(current_user, f, v)
    db.commit(); db.refresh(current_user)
    return current_user

# ── STATS DASHBOARD ───────────────────────────────────────────────────────────
@app.get("/stats/dashboard", tags=["Stats"])
def dashboard_stats(current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    """
    Devuelve:
    - Últimas 4 sesiones con series
    - Volumen total por día (últimos 7 días)
    - Total sesiones, series, kg levantados
    - Grupo muscular más entrenado
    """
    uid = current_user.id

    # Últimas 4 sesiones
    sesiones = (
        db.query(models.Sesion)
        .filter(models.Sesion.usuario_id == uid)
        .order_by(models.Sesion.fecha.desc())
        .limit(4).all()
    )

    # Volumen por día (últimos 7 días)
    week_ago = datetime.now(timezone.utc) - timedelta(days=7)
    series_week = (
        db.query(models.Serie, models.Sesion.fecha)
        .join(models.Sesion)
        .filter(models.Sesion.usuario_id == uid, models.Sesion.fecha >= week_ago)
        .all()
    )

    volumen_dias = {}
    for serie, fecha in series_week:
        day = fecha.strftime("%a")
        volumen_dias[day] = volumen_dias.get(day, 0) + round(serie.peso_kg * serie.repeticiones, 1)

    # Récords: máximo peso por ejercicio
    records_raw = (
        db.query(models.Ejercicio.nombre_ejercicio, func.max(models.Serie.peso_kg))
        .join(models.Serie, models.Ejercicio.id == models.Serie.ejercicio_id)
        .join(models.Sesion, models.Serie.sesion_id == models.Sesion.id)
        .filter(models.Sesion.usuario_id == uid)
        .group_by(models.Ejercicio.nombre_ejercicio)
        .order_by(func.max(models.Serie.peso_kg).desc())
        .limit(5).all()
    )

    # Totales
    total_sesiones = db.query(models.Sesion).filter(models.Sesion.usuario_id == uid).count()
    total_series   = (
        db.query(func.count(models.Serie.id))
        .join(models.Sesion).filter(models.Sesion.usuario_id == uid)
        .scalar() or 0
    )
    total_kg = (
        db.query(func.sum(models.Serie.peso_kg * models.Serie.repeticiones))
        .join(models.Sesion).filter(models.Sesion.usuario_id == uid)
        .scalar() or 0
    )

    # Grupo más entrenado
    grupo_counts = (
        db.query(models.Sesion.grupo_muscular, func.count(models.Sesion.id))
        .filter(models.Sesion.usuario_id == uid)
        .group_by(models.Sesion.grupo_muscular)
        .order_by(func.count(models.Sesion.id).desc())
        .first()
    )

    return {
        "ultimas_sesiones": [
            {
                "id": s.id,
                "grupo_muscular": s.grupo_muscular,
                "fecha": s.fecha.isoformat(),
                "series_count": len(s.series),
                "volumen_total": round(sum(sr.peso_kg * sr.repeticiones for sr in s.series), 1),
            }
            for s in sesiones
        ],
        "volumen_semana": volumen_dias,
        "records": [{"ejercicio": r[0], "max_kg": r[1]} for r in records_raw],
        "totales": {
            "sesiones": total_sesiones,
            "series": total_series,
            "kg_totales": round(float(total_kg), 1),
        },
        "grupo_favorito": grupo_counts[0] if grupo_counts else None,
    }

# ── EJERCICIOS ────────────────────────────────────────────────────────────────
@app.get("/ejercicios", response_model=List[schemas.EjercicioResponse], tags=["Ejercicios"])
def listar_ejercicios(grupo_muscular: Optional[models.GrupoMuscular] = None, db: Session = Depends(get_db)):
    q = db.query(models.Ejercicio)
    if grupo_muscular:
        q = q.filter(models.Ejercicio.grupo_muscular == grupo_muscular)
    return q.all()

@app.post("/ejercicios", response_model=schemas.EjercicioResponse, status_code=201, tags=["Ejercicios"])
def crear_ejercicio(ejercicio: schemas.EjercicioCreate, db: Session = Depends(get_db), _=Depends(get_current_user)):
    db_e = models.Ejercicio(**ejercicio.model_dump())
    db.add(db_e); db.commit(); db.refresh(db_e)
    return db_e

# ── SESIONES ──────────────────────────────────────────────────────────────────
@app.post("/sesiones", response_model=schemas.SesionResponse, status_code=201, tags=["Sesiones"])
def crear_sesion(sesion: schemas.SesionCreate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    db_s = models.Sesion(usuario_id=current_user.id, **sesion.model_dump())
    db.add(db_s); db.commit(); db.refresh(db_s)
    return db_s

@app.get("/sesiones", response_model=List[schemas.SesionResponse], tags=["Sesiones"])
def listar_sesiones(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    return db.query(models.Sesion).filter(models.Sesion.usuario_id == current_user.id).order_by(models.Sesion.fecha.desc()).all()

@app.get("/sesiones/{sesion_id}", response_model=schemas.SesionResponse, tags=["Sesiones"])
def obtener_sesion(sesion_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    s = db.query(models.Sesion).filter(models.Sesion.id == sesion_id, models.Sesion.usuario_id == current_user.id).first()
    if not s: raise HTTPException(404, "Sesión no encontrada.")
    return s

@app.patch("/sesiones/{sesion_id}", response_model=schemas.SesionResponse, tags=["Sesiones"])
def actualizar_sesion(sesion_id: int, notas: Optional[str]=None, duracion_min: Optional[int]=None,
                      db: Session=Depends(get_db), current_user=Depends(get_current_user)):
    s = db.query(models.Sesion).filter(models.Sesion.id==sesion_id, models.Sesion.usuario_id==current_user.id).first()
    if not s: raise HTTPException(404, "Sesión no encontrada.")
    if notas is not None: s.notas = notas
    if duracion_min is not None: s.duracion_min = duracion_min
    db.commit(); db.refresh(s)
    return s

@app.delete("/sesiones/{sesion_id}", status_code=204, tags=["Sesiones"])
def eliminar_sesion(sesion_id: int, db: Session=Depends(get_db), current_user=Depends(get_current_user)):
    s = db.query(models.Sesion).filter(models.Sesion.id==sesion_id, models.Sesion.usuario_id==current_user.id).first()
    if not s: raise HTTPException(404, "Sesión no encontrada.")
    db.delete(s); db.commit()

# ── SERIES ────────────────────────────────────────────────────────────────────
class SerieUpdate(BaseModel):
    peso_kg:      Optional[float] = None
    repeticiones: Optional[int]   = None

@app.post("/sesiones/{sesion_id}/series", response_model=schemas.SerieResponse, status_code=201, tags=["Series"])
def agregar_serie(sesion_id: int, serie: schemas.SerieCreate,
                  db: Session=Depends(get_db), current_user=Depends(get_current_user)):
    sesion = db.query(models.Sesion).filter(models.Sesion.id==sesion_id, models.Sesion.usuario_id==current_user.id).first()
    if not sesion: raise HTTPException(404, "Sesión no encontrada.")
    if not db.query(models.Ejercicio).filter(models.Ejercicio.id==serie.ejercicio_id).first():
        raise HTTPException(404, "Ejercicio no encontrado.")
    db_s = models.Serie(sesion_id=sesion_id, **serie.model_dump())
    db.add(db_s); db.commit(); db.refresh(db_s)
    return db_s

@app.patch("/sesiones/{sesion_id}/series/{serie_id}", response_model=schemas.SerieResponse, tags=["Series"])
def editar_serie(sesion_id: int, serie_id: int, data: SerieUpdate,
                 db: Session=Depends(get_db), current_user=Depends(get_current_user)):
    sesion = db.query(models.Sesion).filter(models.Sesion.id==sesion_id, models.Sesion.usuario_id==current_user.id).first()
    if not sesion: raise HTTPException(404, "Sesión no encontrada.")
    s = db.query(models.Serie).filter(models.Serie.id==serie_id, models.Serie.sesion_id==sesion_id).first()
    if not s: raise HTTPException(404, "Serie no encontrada.")
    if data.peso_kg is not None: s.peso_kg = data.peso_kg
    if data.repeticiones is not None: s.repeticiones = data.repeticiones
    db.commit(); db.refresh(s)
    return s

@app.delete("/sesiones/{sesion_id}/series/{serie_id}", status_code=204, tags=["Series"])
def eliminar_serie(sesion_id: int, serie_id: int,
                   db: Session=Depends(get_db), current_user=Depends(get_current_user)):
    sesion = db.query(models.Sesion).filter(models.Sesion.id==sesion_id, models.Sesion.usuario_id==current_user.id).first()
    if not sesion: raise HTTPException(404, "Sesión no encontrada.")
    s = db.query(models.Serie).filter(models.Serie.id==serie_id, models.Serie.sesion_id==sesion_id).first()
    if not s: raise HTTPException(404, "Serie no encontrada.")
    db.delete(s); db.commit()


# ══════════════════════════════════════════════════════════════════════════════
#  STATS — GRÁFICAS
# ══════════════════════════════════════════════════════════════════════════════

@app.get("/stats/records/{ejercicio_id}", tags=["Stats"])
def record_progression(
    ejercicio_id: int,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Evolución del peso máximo levantado en un ejercicio a lo largo del tiempo."""
    rows = (
        db.query(func.date(models.Sesion.fecha), func.max(models.Serie.peso_kg))
        .join(models.Serie, models.Sesion.id == models.Serie.sesion_id)
        .filter(
            models.Sesion.usuario_id == current_user.id,
            models.Serie.ejercicio_id == ejercicio_id,
        )
        .group_by(func.date(models.Sesion.fecha))
        .order_by(func.date(models.Sesion.fecha))
        .all()
    )
    return [{"fecha": str(r[0]), "max_kg": r[1]} for r in rows]


@app.get("/stats/volumen_semanal", tags=["Stats"])
def volumen_semanal(
    semanas: int = 8,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Volumen total (kg×reps) por semana en las últimas N semanas."""
    from sqlalchemy import text
    rows = db.execute(text("""
        SELECT
            strftime('%Y-W%W', s.fecha) AS semana,
            ROUND(SUM(sr.peso_kg * sr.repeticiones), 1) AS volumen
        FROM sesiones s
        JOIN series sr ON sr.sesion_id = s.id
        WHERE s.usuario_id = :uid
        GROUP BY semana
        ORDER BY semana DESC
        LIMIT :n
    """), {"uid": current_user.id, "n": semanas}).fetchall()
    return [{"semana": r[0], "volumen": r[1]} for r in reversed(rows)]


@app.get("/stats/grupos_dist", tags=["Stats"])
def grupos_distribucion(
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Cantidad de sesiones por grupo muscular."""
    rows = (
        db.query(models.Sesion.grupo_muscular, func.count(models.Sesion.id))
        .filter(models.Sesion.usuario_id == current_user.id)
        .group_by(models.Sesion.grupo_muscular)
        .order_by(func.count(models.Sesion.id).desc())
        .all()
    )
    total = sum(r[1] for r in rows) or 1
    return [{"grupo": r[0], "count": r[1], "pct": round(r[1]/total*100, 1)} for r in rows]


# ══════════════════════════════════════════════════════════════════════════════
#  LOGROS & RACHAS
# ══════════════════════════════════════════════════════════════════════════════

LOGROS_DEF = [
    # ── Primeras veces ────────────────────────────────────────────────────────
    {"id":"first_workout",   "nombre":"Primera Gota de Sudor",  "desc":"Completa tu primera sesión",            "icon":"🩸", "cat":"milestone", "req":1},
    {"id":"workouts_5",      "nombre":"Calentando Motores",     "desc":"Completa 5 sesiones en total",          "icon":"🔥", "cat":"milestone", "req":5},
    {"id":"workouts_10",     "nombre":"En Ritmo",               "desc":"10 sesiones completadas",               "icon":"⚡", "cat":"milestone", "req":10},
    {"id":"workouts_25",     "nombre":"Guerrero del Gimnasio",  "desc":"25 sesiones completadas",               "icon":"⚔️",  "cat":"milestone", "req":25},
    {"id":"workouts_50",     "nombre":"Medio Centenar",         "desc":"50 sesiones completadas",               "icon":"🏅", "cat":"milestone", "req":50},
    {"id":"workouts_100",    "nombre":"Centurión",              "desc":"100 sesiones. Eres una leyenda",         "icon":"👑", "cat":"milestone", "req":100},
    # ── Rachas ────────────────────────────────────────────────────────────────
    {"id":"streak_3",        "nombre":"Tres en Raya",           "desc":"3 días seguidos entrenando",            "icon":"📅", "cat":"racha",     "req":3},
    {"id":"streak_7",        "nombre":"Semana Perfecta",        "desc":"7 días consecutivos",                   "icon":"🗓️", "cat":"racha",     "req":7},
    {"id":"streak_14",       "nombre":"Dos Semanas Sólidas",    "desc":"14 días sin parar",                     "icon":"💎", "cat":"racha",     "req":14},
    {"id":"streak_30",       "nombre":"El Mes del Hierro",      "desc":"30 días consecutivos. Épico",           "icon":"🦾", "cat":"racha",     "req":30},
    # ── Volumen ───────────────────────────────────────────────────────────────
    {"id":"vol_1000",        "nombre":"Primera Tonelada",       "desc":"Levanta 1,000 kg en total",             "icon":"🪨", "cat":"volumen",   "req":1000},
    {"id":"vol_10000",       "nombre":"Diez Mil Kilos",         "desc":"10,000 kg acumulados",                  "icon":"🏔️", "cat":"volumen",   "req":10000},
    {"id":"vol_100000",      "nombre":"Cien Mil Kilos",         "desc":"100,000 kg. Máquina",                   "icon":"🌋", "cat":"volumen",   "req":100000},
    # ── Récords personales ────────────────────────────────────────────────────
    {"id":"pr_50kg",         "nombre":"50 en Barra",            "desc":"Levanta 50 kg en cualquier ejercicio",  "icon":"💪", "cat":"record",    "req":50},
    {"id":"pr_100kg",        "nombre":"El Club de los 100",     "desc":"100 kg en un ejercicio",                "icon":"🎯", "cat":"record",    "req":100},
    {"id":"pr_140kg",        "nombre":"Más que un Auto",        "desc":"140 kg — peso de un automóvil chico",  "icon":"🚗", "cat":"record",    "req":140},
    # ── Variedad ──────────────────────────────────────────────────────────────
    {"id":"all_groups",      "nombre":"Atleta Completo",        "desc":"Entrena los 6 grupos musculares",       "icon":"🌟", "cat":"variedad",  "req":6},
    {"id":"series_100",      "nombre":"Cien Series",            "desc":"100 series registradas en total",       "icon":"📊", "cat":"variedad",  "req":100},
    {"id":"series_500",      "nombre":"Quinientas Series",      "desc":"500 series. Dedicación pura",           "icon":"🔢", "cat":"variedad",  "req":500},
]


def calcular_logros(uid: int, db: Session) -> dict:
    """Calcula racha actual, logros desbloqueados y progreso en cada logro."""
    from datetime import date, timedelta

    # ── Datos base ────────────────────────────────────────────────────────────
    sesiones = (
        db.query(models.Sesion)
        .filter(models.Sesion.usuario_id == uid)
        .order_by(models.Sesion.fecha.desc())
        .all()
    )
    series_all = (
        db.query(models.Serie)
        .join(models.Sesion)
        .filter(models.Sesion.usuario_id == uid)
        .all()
    )

    total_sesiones = len(sesiones)
    total_series   = len(series_all)
    total_kg       = sum(s.peso_kg * s.repeticiones for s in series_all)
    max_kg_ever    = max((s.peso_kg for s in series_all), default=0)
    grupos_hechos  = len({s.grupo_muscular for s in sesiones})

    # ── Racha actual ──────────────────────────────────────────────────────────
    fechas_unicas = sorted({s.fecha.date() for s in sesiones}, reverse=True)
    racha_actual  = 0
    if fechas_unicas:
        today = date.today()
        prev  = today
        for f in fechas_unicas:
            if (prev - f).days <= 1:
                racha_actual += 1
                prev = f
            else:
                break

    racha_max = 0
    if fechas_unicas:
        cur = 1
        for i in range(1, len(fechas_unicas)):
            if (fechas_unicas[i-1] - fechas_unicas[i]).days == 1:
                cur += 1
                racha_max = max(racha_max, cur)
            else:
                cur = 1
        racha_max = max(racha_max, cur)

    # ── Evaluar cada logro ────────────────────────────────────────────────────
    def progreso(logro):
        cat, req = logro["cat"], logro["req"]
        if   cat == "milestone": return min(total_sesiones, req),  req
        elif cat == "racha":     return min(racha_max, req),        req
        elif cat == "volumen":   return min(total_kg, req),         req
        elif cat == "record":    return min(max_kg_ever, req),      req
        elif cat == "variedad":
            if logro["id"] == "all_groups": return min(grupos_hechos, req), req
            else:                           return min(total_series, req),   req
        return 0, req

    logros_resultado = []
    for l in LOGROS_DEF:
        actual, meta = progreso(l)
        desbloqueado  = actual >= meta
        logros_resultado.append({
            **l,
            "desbloqueado": desbloqueado,
            "progreso":     round(float(actual), 1),
            "meta":         meta,
            "pct":          min(round(actual / meta * 100, 1), 100),
        })

    desbloqueados = sum(1 for l in logros_resultado if l["desbloqueado"])

    return {
        "racha_actual":    racha_actual,
        "racha_maxima":    racha_max,
        "total_sesiones":  total_sesiones,
        "total_series":    total_series,
        "total_kg":        round(float(total_kg), 1),
        "max_kg_ever":     max_kg_ever,
        "desbloqueados":   desbloqueados,
        "total_logros":    len(LOGROS_DEF),
        "logros":          logros_resultado,
    }


@app.get("/logros", tags=["Logros"])
def get_logros(
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Devuelve racha, métricas y todos los logros con progreso."""
    return calcular_logros(current_user.id, db)