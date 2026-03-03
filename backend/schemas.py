from pydantic import BaseModel, EmailStr, ConfigDict, field_validator
from typing import Optional, List
from datetime import datetime
from models import ObjetivoFisico, NivelExperiencia, GrupoMuscular, TipoMovimiento


# ─── Auth ─────────────────────────────────────────────────────────────────────

class RegisterRequest(BaseModel):
    """POST /auth/register"""
    nombre:            str
    email:             EmailStr
    password:          str
    objetivo_fisico:   ObjetivoFisico
    nivel_experiencia: NivelExperiencia

    @field_validator("password")
    @classmethod
    def password_min_length(cls, v: str) -> str:
        if len(v) < 6:
            raise ValueError("El password debe tener al menos 6 caracteres.")
        return v

    @field_validator("nombre")
    @classmethod
    def nombre_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("El nombre no puede estar vacío.")
        return v.strip()


class LoginRequest(BaseModel):
    """POST /auth/login"""
    email:    EmailStr
    password: str


class TokenResponse(BaseModel):
    """Respuesta tras login/registro exitoso."""
    access_token: str
    token_type:   str = "bearer"
    usuario:      "UsuarioResponse"


# ─── Usuario ──────────────────────────────────────────────────────────────────

class UsuarioUpdate(BaseModel):
    nombre:            Optional[str] = None
    objetivo_fisico:   Optional[ObjetivoFisico] = None
    nivel_experiencia: Optional[NivelExperiencia] = None


class UsuarioResponse(BaseModel):
    """Nunca expone password_hash."""
    id:                int
    nombre:            str
    email:             str
    objetivo_fisico:   ObjetivoFisico
    nivel_experiencia: NivelExperiencia
    model_config = ConfigDict(from_attributes=True)


TokenResponse.model_rebuild()


# ─── Ejercicio ────────────────────────────────────────────────────────────────

class EjercicioCreate(BaseModel):
    nombre_ejercicio: str
    grupo_muscular:   GrupoMuscular
    tipo_movimiento:  TipoMovimiento


class EjercicioResponse(EjercicioCreate):
    id: int
    model_config = ConfigDict(from_attributes=True)


# ─── Serie ────────────────────────────────────────────────────────────────────

class SerieCreate(BaseModel):
    ejercicio_id: int
    peso_kg:      float
    repeticiones: int
    orden:        Optional[int] = 1


class SerieResponse(SerieCreate):
    id:        int
    sesion_id: int
    ejercicio: EjercicioResponse
    model_config = ConfigDict(from_attributes=True)


# ─── Sesion ───────────────────────────────────────────────────────────────────

class SesionCreate(BaseModel):
    grupo_muscular: GrupoMuscular
    notas:          Optional[str] = None
    duracion_min:   Optional[int] = None


class SesionResponse(BaseModel):
    id:             int
    usuario_id:     int
    grupo_muscular: GrupoMuscular
    fecha:          datetime
    notas:          Optional[str]
    duracion_min:   Optional[int]
    series:         List[SerieResponse] = []
    model_config = ConfigDict(from_attributes=True)