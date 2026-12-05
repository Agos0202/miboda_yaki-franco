-- =====================================================================
-- Base de datos de la invitación (Supabase)
--
-- CÓMO INSTALARLA
--  1. Crear un proyecto en https://supabase.com (región: São Paulo).
--  2. SQL Editor > New query > pegar TODO este archivo > Run.
--     Se puede volver a ejecutar sin perder datos.
--  3. Crear el usuario de los novios: en una consulta NUEVA del SQL Editor
--     (no en este archivo, que se sube a GitHub), ejecutar:
--
--       select public.definir_admin('USUARIO', 'CONTRASEÑA');
--
--     Sirve también para cambiar la contraseña.
--  4. Copiar la Project URL y la clave pública (Publishable key, o "anon")
--     en supabaseUrl y supabaseKey de src/config.js.
--     NUNCA usar ahí la clave "secret" / "service_role".
-- =====================================================================

-- ---------- Tablas ----------

-- Una fila por persona. "grupo" une a quienes confirmaron juntos.
create table if not exists public.invitados (
  id             uuid primary key default gen_random_uuid(),
  grupo          uuid not null default gen_random_uuid(),
  orden          smallint not null default 0,
  nombre         text not null check (char_length(btrim(nombre)) between 1 and 80),
  asiste         boolean not null,
  menor3         boolean not null default false,
  menu           text not null default '' check (char_length(menu) <= 40),
  restricciones  text[] not null default '{}'
                 check (cardinality(restricciones) <= 10
                        and char_length(array_to_string(restricciones, '')) <= 300),
  alergias       text not null default '' check (char_length(alergias) <= 200),
  canciones      text not null default '' check (char_length(canciones) <= 500),
  mensaje        text not null default '' check (char_length(mensaje) <= 500),
  mesa           smallint check (mesa between 1 and 100), -- null = sin mesa
  creado_en      timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

create index if not exists invitados_grupo_idx on public.invitados (grupo);

-- Una única fila con la configuración del salón.
create table if not exists public.configuracion_mesas (
  id        boolean primary key default true check (id),
  cantidad  smallint not null default 10 check (cantidad between 1 and 100),
  capacidad smallint not null default 10 check (capacidad between 1 and 100)
);

insert into public.configuracion_mesas (id) values (true) on conflict do nothing;

-- Quien no asiste no ocupa mesa ni lleva menú.
create or replace function public.preparar_invitado()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.nombre := btrim(new.nombre);
  new.actualizado_en := now();
  if not new.asiste then
    new.mesa := null;
    new.menor3 := false;
    new.menu := '';
    new.restricciones := '{}';
    new.alergias := '';
    new.canciones := '';
  end if;
  return new;
end;
$$;

drop trigger if exists preparar_invitado on public.invitados;
create trigger preparar_invitado
  before insert or update on public.invitados
  for each row execute function public.preparar_invitado();

-- ---------- Administrador ----------
-- La contraseña se guarda cifrada (bcrypt) y la sesión, como huella sha256.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.admin_usuarios (
  usuario         text primary key check (usuario = lower(btrim(usuario)) and usuario <> ''),
  clave_hash      text not null,
  intentos        smallint not null default 0,
  bloqueado_hasta timestamptz
);

create table if not exists public.admin_sesiones (
  token_hash text primary key,
  usuario    text not null references public.admin_usuarios (usuario) on delete cascade,
  vence_en   timestamptz not null
);

-- ---------- Seguridad ----------
-- Nadie accede a las tablas desde la página: solo a través de las funciones.

alter table public.invitados           enable row level security;
alter table public.configuracion_mesas enable row level security;
alter table public.admin_usuarios      enable row level security;
alter table public.admin_sesiones      enable row level security;

revoke all on public.invitados, public.configuracion_mesas,
              public.admin_usuarios, public.admin_sesiones
  from anon, authenticated;

-- Restos de la versión anterior, que usaba las cuentas de Supabase.
drop policy if exists "Solo administradores" on public.invitados;
drop policy if exists "Solo administradores" on public.configuracion_mesas;
drop function if exists public.guardar_mesas(integer, integer, jsonb);
drop function if exists public.es_admin();
drop table if exists public.administradores;

-- Crea el usuario o le cambia la contraseña. Solo desde el SQL Editor.
create or replace function public.definir_admin(p_usuario text, p_clave text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_usuario text := lower(btrim(p_usuario));
begin
  if char_length(p_clave) < 8 or octet_length(p_clave) > 72 then
    raise exception 'La contraseña tiene que tener entre 8 y 72 caracteres.';
  end if;
  insert into public.admin_usuarios (usuario, clave_hash)
  values (v_usuario, extensions.crypt(p_clave, extensions.gen_salt('bf', 10)))
  on conflict (usuario) do update
    set clave_hash = excluded.clave_hash, intentos = 0, bloqueado_hasta = null;
  delete from public.admin_sesiones where usuario = v_usuario;
  return 'Listo: usuario ' || v_usuario;
end;
$$;

-- Devuelve {"token": ...} o {"error": ...}. No usa excepciones porque
-- desharían el conteo de intentos fallidos.
create or replace function public.admin_entrar(p_usuario text, p_clave text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin public.admin_usuarios;
  v_token text;
begin
  select * into v_admin from public.admin_usuarios
  where usuario = lower(btrim(p_usuario))
  for update;

  if v_admin.bloqueado_hasta > now() then
    return jsonb_build_object('error',
      'Demasiados intentos. Esperá 5 minutos y probá de nuevo.');
  end if;

  if v_admin.usuario is null or p_clave is null
     or extensions.crypt(p_clave, v_admin.clave_hash) <> v_admin.clave_hash then
    update public.admin_usuarios
    set intentos = case when intentos >= 9 then 0 else intentos + 1 end,
        bloqueado_hasta = case when intentos >= 9 then now() + interval '5 minutes' end
    where usuario = v_admin.usuario;
    return jsonb_build_object('error', 'El usuario o la contraseña no son correctos.');
  end if;

  update public.admin_usuarios set intentos = 0, bloqueado_hasta = null
  where usuario = v_admin.usuario;
  delete from public.admin_sesiones where vence_en < now();

  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.admin_sesiones (token_hash, usuario, vence_en)
  values (encode(extensions.digest(v_token, 'sha256'), 'hex'), v_admin.usuario,
          now() + interval '7 days');
  return jsonb_build_object('token', v_token);
end;
$$;

create or replace function public.admin_verificar(p_token text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.admin_sesiones
    where token_hash = encode(extensions.digest(coalesce(p_token, ''), 'sha256'), 'hex')
      and vence_en > now()
  ) then
    raise exception 'Tu sesión venció. Cerrá sesión y volvé a entrar.';
  end if;
end;
$$;

create or replace function public.admin_salir(p_token text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.admin_sesiones
  where token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex');
$$;

create or replace function public.admin_listar(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.admin_verificar(p_token);
  return jsonb_build_object(
    'personas', coalesce(
      (select jsonb_agg(to_jsonb(i) order by i.creado_en, i.orden, i.id)
       from public.invitados i), '[]'),
    'mesas',
      (select jsonb_build_object('cantidad', cantidad, 'capacidad', capacidad)
       from public.configuracion_mesas)
  );
end;
$$;

-- Agrega o modifica una persona, sin tocar su mesa.
create or replace function public.admin_guardar_persona(p_token text, p_persona jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.admin_verificar(p_token);
  insert into public.invitados
    (id, grupo, nombre, asiste, menor3, menu, restricciones, alergias)
  values (
    (p_persona ->> 'id')::uuid,
    (p_persona ->> 'grupo')::uuid,
    coalesce(p_persona ->> 'nombre', ''),
    (p_persona ->> 'asiste')::boolean,
    coalesce((p_persona ->> 'menor3')::boolean, false),
    coalesce(p_persona ->> 'menu', ''),
    array(select jsonb_array_elements_text(coalesce(p_persona -> 'restricciones', '[]'))),
    btrim(coalesce(p_persona ->> 'alergias', ''))
  )
  on conflict (id) do update set
    nombre = excluded.nombre,
    asiste = excluded.asiste,
    menor3 = excluded.menor3,
    menu = excluded.menu,
    restricciones = excluded.restricciones,
    alergias = excluded.alergias;
end;
$$;

create or replace function public.admin_borrar_persona(p_token text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.admin_verificar(p_token);
  delete from public.invitados where id = p_id;
end;
$$;

-- Guarda la organización completa de las mesas en una sola operación.
-- p_asignaciones: { "id del invitado": número de mesa (0 = sin mesa) }
create or replace function public.admin_guardar_mesas(
  p_token        text,
  p_cantidad     integer,
  p_capacidad    integer,
  p_asignaciones jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.admin_verificar(p_token);

  update public.configuracion_mesas
  set cantidad = p_cantidad, capacidad = p_capacidad
  where id;

  update public.invitados i
  set mesa = nullif(a.value::smallint, 0)
  from jsonb_each_text(p_asignaciones) a
  where i.id = a.key::uuid
    and i.mesa is distinct from nullif(a.value::smallint, 0);
end;
$$;

-- ---------- Confirmación de los invitados ----------

-- Guarda la respuesta de un grupo. Si ya había respondido, la reemplaza y
-- conserva la mesa de quienes siguen en la lista.
create or replace function public.confirmar(
  p_grupo     uuid,
  p_asiste    boolean,
  p_personas  jsonb,
  p_canciones text default '',
  p_mensaje   text default ''
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_grupo is null or p_asiste is null
     or p_personas is null or jsonb_typeof(p_personas) <> 'array' then
    raise exception 'Faltan datos en la confirmación.';
  end if;
  if jsonb_array_length(p_personas) not between 1 and 10 then
    raise exception 'Se pueden confirmar entre 1 y 10 personas.';
  end if;
  -- Freno por si alguien intenta llenar la base.
  if (select count(*) from public.invitados) >= 900 then
    raise exception 'No se pueden recibir más confirmaciones.';
  end if;

  delete from public.invitados
  where grupo = p_grupo
    and id not in (
      select (x ->> 'id')::uuid from jsonb_array_elements(p_personas) x
      where x ->> 'id' is not null
    );

  insert into public.invitados as i
    (id, grupo, orden, nombre, asiste, menor3, menu, restricciones, alergias,
     canciones, mensaje)
  select
    (x ->> 'id')::uuid,
    p_grupo,
    n - 1,
    coalesce(x ->> 'nombre', ''),
    p_asiste,
    coalesce((x ->> 'menor3')::boolean, false),
    coalesce(x ->> 'menu', ''),
    array(select jsonb_array_elements_text(coalesce(x -> 'restricciones', '[]'))),
    btrim(coalesce(x ->> 'alergias', '')),
    -- Las canciones y el mensaje son del grupo: van con la primera persona.
    case when n = 1 then btrim(coalesce(p_canciones, '')) else '' end,
    case when n = 1 then btrim(coalesce(p_mensaje, '')) else '' end
  from jsonb_array_elements(p_personas) with ordinality as t (x, n)
  on conflict (id) do update set
    orden = excluded.orden,
    nombre = excluded.nombre,
    asiste = excluded.asiste,
    menor3 = excluded.menor3,
    menu = excluded.menu,
    restricciones = excluded.restricciones,
    alergias = excluded.alergias,
    canciones = excluded.canciones,
    mensaje = excluded.mensaje
  where i.grupo = excluded.grupo; -- nadie puede pisar a otro grupo
end;
$$;

-- ---------- Permisos de las funciones ----------
-- La página usa el rol "anon". Las internas no se pueden llamar desde afuera.

revoke execute on function
  public.preparar_invitado(),
  public.definir_admin(text, text),
  public.admin_verificar(text)
from public, anon, authenticated;

grant execute on function
  public.confirmar(uuid, boolean, jsonb, text, text),
  public.admin_entrar(text, text),
  public.admin_salir(text),
  public.admin_listar(text),
  public.admin_guardar_persona(text, jsonb),
  public.admin_borrar_persona(text, uuid),
  public.admin_guardar_mesas(text, integer, integer, jsonb)
to anon;

-- Que la API tome los cambios al instante.
notify pgrst, 'reload schema';
