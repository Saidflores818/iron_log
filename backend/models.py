from sqlalchemy import Column, Integer, String, Enum, Float, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from database import Base
from datetime import datetime
import enum


# ─── Enums ────────────────────────────────────────────────────────────────────

class ObjetivoFisico(str, enum.Enum):
    volumen       = "volumen"
    definicion    = "definicion"
    mantenimiento = "mantenimiento"


class NivelExperiencia(str, enum.Enum):
    principiante = "principiante"
    intermedio   = "intermedio"
    avanzado     = "avanzado"


class GrupoMuscular(str, enum.Enum):
    push    = "push"
    pull    = "pull"
    legs    = "legs"
    arms    = "arms"
    back    = "back"
    core    = "core"


class TipoMovimiento(str, enum.Enum):
    compuesto = "compuesto"
    aislado   = "aislado"


# ─── Modelos ──────────────────────────────────────────────────────────────────

class Usuario(Base):
    __tablename__ = "usuarios"

    id                = Column(Integer, primary_key=True, index=True)
    nombre            = Column(String(100), nullable=False)
    email             = Column(String(150), unique=True, index=True, nullable=False)
    password_hash     = Column(String(200), nullable=False)          # ← NUEVO
    objetivo_fisico   = Column(Enum(ObjetivoFisico), nullable=False)
    nivel_experiencia = Column(Enum(NivelExperiencia), nullable=False)

    sesiones = relationship("Sesion", back_populates="usuario")


class Ejercicio(Base):
    __tablename__ = "ejercicios"

    id               = Column(Integer, primary_key=True, index=True)
    nombre_ejercicio = Column(String(150), nullable=False)
    grupo_muscular   = Column(Enum(GrupoMuscular), nullable=False, index=True)
    tipo_movimiento  = Column(Enum(TipoMovimiento), nullable=False)


class Sesion(Base):
    __tablename__ = "sesiones"

    id             = Column(Integer, primary_key=True, index=True)
    usuario_id     = Column(Integer, ForeignKey("usuarios.id"), nullable=False)
    grupo_muscular = Column(Enum(GrupoMuscular), nullable=False)
    fecha          = Column(DateTime, default=datetime.utcnow)
    notas          = Column(String(300), nullable=True)
    duracion_min   = Column(Integer, nullable=True)

    usuario = relationship("Usuario", back_populates="sesiones")
    series  = relationship("Serie", back_populates="sesion", cascade="all, delete-orphan")


class Serie(Base):
    __tablename__ = "series"

    id            = Column(Integer, primary_key=True, index=True)
    sesion_id     = Column(Integer, ForeignKey("sesiones.id"), nullable=False)
    ejercicio_id  = Column(Integer, ForeignKey("ejercicios.id"), nullable=False)
    peso_kg       = Column(Float, nullable=False, default=0)
    repeticiones  = Column(Integer, nullable=False)
    orden         = Column(Integer, default=1)

    sesion    = relationship("Sesion", back_populates="series")
    ejercicio = relationship("Ejercicio")