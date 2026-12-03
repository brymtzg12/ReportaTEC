-- ============================================================
-- ReportaTEC · 0006 · Colonias y ejidos reales, y colonia escrita por el ciudadano
-- Se corre después de 0005.
--
-- Fuentes de la lista (diciembre 2026):
--   · INEGI, Catálogo de localidades del municipio 05033 (coordenadas y población).
--     Se incluyen las localidades con habitantes; las que el INEGI marca sin población
--     solo entran si Correos de México (SEPOMEX) todavía les asigna código postal.
--   · SEPOMEX, Catálogo de códigos postales (colonias de la ciudad, ejidos y rancherías).
--   · INEGI, DENUE (directorio de negocios): colonias en uso en la ciudad que no están
--     en SEPOMEX, y el punto aproximado de cada colonia.
--   · OpenStreetMap (Overpass): pueblos y ejidos del municipio.
-- Si falta alguna, el ciudadano la puede escribir y queda en reportes.localidad_texto.
-- ============================================================

-- ---------- Catálogo ----------
alter table public.localidades
  add column activa        boolean not null default true,
  add column codigo_postal text check (codigo_postal ~ '^[0-9]{5}$'),
  add column fuente        text;
comment on column public.localidades.activa is 'Si es false no aparece en el formulario (se conserva por los reportes que ya la usan).';
comment on column public.localidades.fuente is 'De dónde salió: INEGI, SEPOMEX, DENUE y/o OSM.';

-- Las de ejemplo del seed ya no se ofrecen (Zona Centro se queda y se actualiza abajo).
update public.localidades set activa = false
where nombre in ('Colonia de ejemplo Norte', 'Colonia de ejemplo Sur', 'Ejido de ejemplo A', 'Ejido de ejemplo B');

insert into public.localidades (nombre, tipo, zona_id, centro, codigo_postal, fuente)
select
  v.nombre,
  v.tipo::public.tipo_localidad,
  z.id,
  case when v.lat is not null
    then extensions.st_setsrid(extensions.st_makepoint(v.lng, v.lat), 4326)::extensions.geography end,
  v.cp,
  v.fuente
from (values
  ('Agua Nueva', 'colonia', 'Norte', 25.75892, -102.99566, '27845', 'SEPOMEX+DENUE'),
  ('Altamira', 'colonia', 'Norte', 25.76807, -102.96773, '27812', 'SEPOMEX+DENUE'),
  ('Ampliación Agua Nueva', 'colonia', 'Sur', 25.75714, -103.00372, '27845', 'SEPOMEX+DENUE'),
  ('Ampliación Barrio Nuevo', 'colonia', 'Sur', 25.75330, -102.99236, '27870', 'DENUE'),
  ('Ampliación El Ancora', 'colonia', 'Norte', 25.76910, -102.98257, '27810', 'DENUE'),
  ('Ampliación El Fénix', 'colonia', 'Norte', 25.76711, -102.98763, '27810', 'DENUE'),
  ('Ampliación La Quinta', 'colonia', 'Sur', 25.75250, -102.99515, '27847', 'DENUE'),
  ('Ampliación La Trinidad', 'colonia', 'Norte', 25.76476, -102.98986, '27822', 'DENUE'),
  ('Ampliación Las Américas', 'colonia', 'Sur', 25.74381, -102.98569, '27880', 'DENUE'),
  ('Ampliación Las Rosas', 'colonia', 'Norte', 25.76071, -102.97479, '27850', 'DENUE'),
  ('Ampliación Lázaro Cárdenas', 'colonia', 'Norte', 25.76459, -102.97050, '27839', 'SEPOMEX+DENUE'),
  ('Ampliación Ramos Arizpe', 'colonia', 'Norte', 25.76238, -102.96936, '27839', 'DENUE'),
  ('Ampliación Valle del Norte', 'colonia', 'Norte', 25.76733, -102.96957, '27812', 'DENUE'),
  ('Aníbal Flores Neira', 'colonia', 'Sur', 25.75769, -102.99742, '27846', 'SEPOMEX+DENUE'),
  ('Barrio Monterrey', 'colonia', 'Norte', 25.76607, -102.98192, '27830', 'SEPOMEX+DENUE'),
  ('Barrio Nuevo', 'colonia', 'Centro', 25.75521, -102.98975, '27805', 'SEPOMEX+DENUE'),
  ('Barrio Saltillo', 'colonia', 'Centro', 25.75986, -102.97672, '27850', 'SEPOMEX+DENUE'),
  ('Barrio San Luis', 'colonia', 'Centro', 25.75122, -102.98577, '27804', 'SEPOMEX+DENUE'),
  ('Barrio de Guadalupe', 'colonia', 'Sur', 25.74929, -102.97838, '27880', 'SEPOMEX+DENUE'),
  ('Burócratas Municipales', 'colonia', 'Norte', 25.77113, -102.98245, '27810', 'SEPOMEX+DENUE'),
  ('Cerrada San Fernando', 'colonia', 'Norte', 25.77333, -102.98007, '27810', 'DENUE'),
  ('Del Valle', 'colonia', 'Sur', 25.75541, -102.99408, '27848', 'SEPOMEX+DENUE'),
  ('Diana Laura Rioja de Colosio', 'colonia', 'Sur', null, null, '27845', 'SEPOMEX'),
  ('El Ancora', 'colonia', 'Norte', 25.76731, -102.98099, '27810', 'SEPOMEX+DENUE'),
  ('El Chamizal', 'colonia', 'Sur', 25.75593, -102.99953, '27845', 'SEPOMEX+DENUE'),
  ('El Fénix', 'colonia', 'Centro', 25.76247, -102.97842, '27850', 'SEPOMEX+DENUE'),
  ('El Limón', 'colonia', 'Sur', 25.75030, -102.99989, '27847', 'DENUE'),
  ('El Mirador', 'colonia', 'Sur', 25.75733, -103.01019, '27845', 'SEPOMEX+DENUE'),
  ('El Triángulo', 'colonia', 'Norte', 25.76059, -102.96785, '27850', 'SEPOMEX+DENUE'),
  ('Eliseo Mendoza Berrueto', 'colonia', 'Norte', 25.76865, -102.97583, '27811', 'SEPOMEX+DENUE'),
  ('Emiliano Zapata', 'colonia', 'Sur', 25.75061, -102.98200, '27880', 'SEPOMEX+DENUE'),
  ('FOVISSSTE', 'colonia', 'Norte', null, null, '27810', 'SEPOMEX'),
  ('Fonhapo', 'colonia', 'Norte', null, null, '27810', 'SEPOMEX'),
  ('Fraccionamiento Mayrán', 'colonia', 'Sur', 25.75304, -103.00730, '27845', 'DENUE'),
  ('Francisco I. Madero', 'colonia', 'Sur', 25.74432, -102.98829, '27870', 'SEPOMEX+DENUE'),
  ('Francisco Villa', 'colonia', 'Sur', 25.74702, -102.98679, '27890', 'SEPOMEX+DENUE'),
  ('INFONAVIT', 'colonia', 'Norte', 25.76745, -102.97554, '27811', 'SEPOMEX+DENUE'),
  ('Jorge Abdala', 'colonia', 'Sur', 25.74085, -102.98053, '27880', 'DENUE'),
  ('Junta Cívica Francisco I. Madero', 'colonia', 'Norte', null, null, '27823', 'SEPOMEX'),
  ('La América', 'colonia', 'Norte', null, null, '27813', 'SEPOMEX'),
  ('La Quinta', 'colonia', 'Sur', 25.75265, -102.99525, '27847', 'SEPOMEX+DENUE'),
  ('La Trinidad', 'colonia', 'Norte', 25.76176, -102.98991, '27820', 'SEPOMEX+DENUE'),
  ('Las Américas', 'colonia', 'Sur', 25.74190, -102.98539, '27890', 'SEPOMEX+DENUE'),
  ('Las Carolinas', 'colonia', 'Norte', 25.77664, -102.98146, '27813', 'DENUE'),
  ('Las Catarinas', 'colonia', 'Sur', 25.74714, -103.00196, '27870', 'SEPOMEX+DENUE'),
  ('Las Habas', 'colonia', 'Norte', 25.76021, -102.97226, '27850', 'SEPOMEX+DENUE'),
  ('Las Margaritas', 'colonia', 'Norte', 25.76003, -102.97013, '27850', 'SEPOMEX+DENUE'),
  ('Las Misiones', 'colonia', 'Sur', null, null, '27863', 'SEPOMEX'),
  ('Las Palmas', 'colonia', 'Norte', 25.77142, -102.98690, '27810', 'SEPOMEX+DENUE'),
  ('Las Rosas', 'colonia', 'Norte', 25.75945, -102.97390, '27850', 'SEPOMEX+DENUE'),
  ('Las Rosas Popular', 'colonia', 'Norte', null, null, '27850', 'SEPOMEX'),
  ('Los Nogales', 'colonia', 'Norte', 25.76714, -102.97838, '27811', 'SEPOMEX+DENUE'),
  ('Los Olivos', 'colonia', 'Sur', 25.75159, -103.00062, '27845', 'DENUE'),
  ('Los Sauces', 'colonia', 'Sur', 25.75138, -102.99303, '27870', 'SEPOMEX+DENUE'),
  ('Luis Donaldo Colosio', 'colonia', 'Norte', 25.76533, -102.96721, '27838', 'SEPOMEX+DENUE'),
  ('Lázaro Cárdenas', 'colonia', 'Norte', 25.76513, -102.97619, '27830', 'SEPOMEX+DENUE'),
  ('Maura Gómez', 'colonia', 'Norte', 25.77174, -102.98576, '27813', 'SEPOMEX+DENUE'),
  ('Miguel Hidalgo', 'colonia', 'Centro', 25.75334, -102.97700, '27860', 'SEPOMEX+DENUE'),
  ('Obrera Benito Juárez', 'colonia', 'Centro', 25.75485, -102.97864, '27860', 'SEPOMEX+DENUE'),
  ('Parque Industrial Amistad', 'colonia', 'Norte', 25.77447, -102.98217, '27800', 'DENUE'),
  ('Parque Industrial San Pedro', 'colonia', 'Norte', 25.76123, -103.01626, '27845', 'SEPOMEX+DENUE'),
  ('Popular El Fénix', 'colonia', 'Norte', 25.76943, -102.98759, '27810', 'SEPOMEX+DENUE'),
  ('Popular San Isidro', 'colonia', 'Norte', 25.76428, -102.99531, '27822', 'SEPOMEX+DENUE'),
  ('Privadas Mayrán', 'colonia', 'Sur', 25.75582, -103.00574, '27845', 'DENUE'),
  ('Proletaria Benito Juárez', 'colonia', 'Norte', 25.76161, -102.99292, '27840', 'SEPOMEX+DENUE'),
  ('Prolongación Las Rosas', 'colonia', 'Norte', 25.75874, -102.97030, '27859', 'DENUE'),
  ('Ramos Arizpe', 'colonia', 'Norte', 25.76250, -102.97204, '27838', 'SEPOMEX+DENUE'),
  ('Raúl Gómez Espinoza', 'colonia', 'Norte', 25.76915, -102.98481, '27810', 'SEPOMEX+DENUE'),
  ('San José', 'colonia', 'Norte', 25.76892, -102.98938, '27800', 'DENUE'),
  ('San José de los Cerritos', 'colonia', 'Norte', 25.77443, -102.98417, '27810', 'DENUE'),
  ('Terrenos del Ejido El Ancora', 'colonia', 'Norte', 25.75839, -103.00166, '27840', 'DENUE'),
  ('Valle del Norte', 'colonia', 'Norte', 25.76759, -102.97328, '27812', 'DENUE'),
  ('Valparaíso', 'colonia', 'Sur', 25.74647, -102.98042, '27880', 'SEPOMEX+DENUE'),
  ('Villa Magisterial Los Tulipanes', 'colonia', 'Norte', 25.75790, -102.99433, '27848', 'SEPOMEX+DENUE'),
  ('Villas de La América', 'colonia', 'Norte', 25.77275, -102.98870, '27813', 'SEPOMEX+DENUE'),
  ('Villas del Desierto', 'colonia', 'Sur', 25.75169, -102.97390, '27860', 'DENUE'),
  ('Viviendas Populares', 'colonia', 'Sur', 25.74993, -102.98928, '27804', 'SEPOMEX+DENUE'),
  ('Zona Centro', 'colonia', 'Centro', 25.75724, -102.98243, '27800', 'SEPOMEX+DENUE'),
  ('Zona Industrial', 'colonia', 'Sur', 25.75598, -102.97435, '27863', 'DENUE'),
  ('Aarón Loma', 'ejido', 'Ejidos', 25.81495, -103.10677, null, 'INEGI'),
  ('Abraham Saucedo', 'ejido', 'Ejidos', 25.80763, -103.06306, null, 'INEGI'),
  ('Adolfo Cedillo Morín', 'ejido', 'Ejidos', 25.75460, -103.04432, null, 'INEGI'),
  ('Alejandro Balderas Llanas', 'ejido', 'Ejidos', 25.79200, -103.18427, null, 'INEGI'),
  ('Alejandría', 'ejido', 'Ejidos', 25.66236, -103.06045, '27956', 'INEGI+SEPOMEX'),
  ('Alejandrías', 'ejido', 'Ejidos', 25.66229, -103.06020, null, 'OSM'),
  ('Alejo González (Bilbao)', 'ejido', 'Ejidos', 25.82326, -103.19372, '27944', 'INEGI+OSM+SEPOMEX'),
  ('Ampliación Santa Brígida', 'ejido', 'Ejidos', 25.68620, -103.07176, null, 'INEGI'),
  ('Andrés Sandoval', 'ejido', 'Ejidos', 25.73098, -103.00577, null, 'INEGI'),
  ('Aquiles Serdán', 'ejido', 'Ejidos', 25.81415, -103.11215, '27943', 'INEGI+SEPOMEX'),
  ('Australia', 'ejido', 'Ejidos', 25.75859, -102.95002, null, 'INEGI'),
  ('Benito Borrego Castillo', 'ejido', 'Ejidos', 25.75228, -103.04440, null, 'INEGI'),
  ('Beta Santa Mónica', 'ejido', 'Ejidos', null, null, '27944', 'SEPOMEX'),
  ('Beta Santa Mónica [Sociedad de Producción Rural]', 'ejido', 'Ejidos', 25.74333, -103.17081, '27948', 'SEPOMEX'),
  ('Betania', 'ejido', 'Ejidos', 25.71654, -102.99987, null, 'INEGI'),
  ('Bolívar', 'ejido', 'Ejidos', 25.77642, -103.01256, '27953', 'INEGI+OSM+SEPOMEX'),
  ('Buenavista', 'ejido', 'Ejidos', 25.73003, -103.00129, '27954', 'OSM+SEPOMEX'),
  ('Candelaria', 'ejido', 'Ejidos', 25.71473, -102.97206, '27954', 'INEGI+OSM+SEPOMEX'),
  ('Carlos Salinas de Gortari (San Salvador)', 'ejido', 'Ejidos', 25.74168, -103.01835, '27958', 'INEGI+SEPOMEX'),
  ('Carolina del Norte', 'ejido', 'Ejidos', 25.79652, -102.99704, '27953', 'INEGI+SEPOMEX'),
  ('Carolinas', 'ejido', 'Ejidos', 25.77631, -102.99105, '27953', 'INEGI+SEPOMEX'),
  ('Casa Blanca (Las Chivas)', 'ejido', 'Ejidos', 25.70778, -103.03715, null, 'INEGI'),
  ('Casa San Isidro', 'ejido', 'Ejidos', 25.81220, -102.98088, null, 'INEGI'),
  ('Caseta Kilómetro 44', 'ejido', 'Ejidos', 25.75149, -103.17916, null, 'INEGI'),
  ('Charco Verde', 'ejido', 'Ejidos', 25.78634, -103.08238, '27953', 'INEGI+SEPOMEX'),
  ('Chito Robles', 'ejido', 'Ejidos', 25.70279, -102.95123, null, 'INEGI'),
  ('Cleto', 'ejido', 'Ejidos', 25.69923, -102.88344, '27970', 'INEGI+SEPOMEX'),
  ('Colonia Agrícola Aquiles Serdán Número Dos', 'ejido', 'Ejidos', 25.77791, -103.15558, '27948', 'SEPOMEX'),
  ('Concordia (La Rosita)', 'ejido', 'Ejidos', 25.78238, -103.11536, '27950', 'INEGI+OSM+SEPOMEX'),
  ('Cristina Lozano', 'ejido', 'Ejidos', 25.76569, -103.21865, null, 'INEGI'),
  ('Cuarto Lote Flores', 'ejido', 'Ejidos', 25.78093, -102.95823, null, 'INEGI'),
  ('Cuatro Caminos', 'ejido', 'Ejidos', 25.79281, -103.11320, null, 'INEGI'),
  ('Cuauhtémoc Cárdenas (Medio Pulmón)', 'ejido', 'Ejidos', 25.91446, -103.16220, '27945', 'INEGI+SEPOMEX'),
  ('Diez de Mayo (El Chorizo)', 'ejido', 'Ejidos', 25.80135, -103.18517, null, 'INEGI'),
  ('Diez de Mayo (El Grupo)', 'ejido', 'Ejidos', 25.79371, -103.16985, null, 'INEGI'),
  ('Diez de Mayo (Las Casitas)', 'ejido', 'Ejidos', 25.79440, -103.18155, '27944', 'INEGI+SEPOMEX'),
  ('Diez de Mayo (Los Ramírez)', 'ejido', 'Ejidos', 25.79108, -103.18111, null, 'INEGI'),
  ('Don José (El Recuerdo)', 'ejido', 'Ejidos', 25.91007, -103.14275, '27946', 'SEPOMEX'),
  ('Doroteo Arango', 'ejido', 'Ejidos', null, null, '27950', 'SEPOMEX'),
  ('Edén', 'ejido', 'Ejidos', 25.82016, -103.16655, null, 'INEGI'),
  ('Efraín Rocha Sánchez', 'ejido', 'Ejidos', 25.77284, -103.10158, null, 'INEGI'),
  ('Efraín Verastegui', 'ejido', 'Ejidos', 25.75461, -103.10168, null, 'INEGI'),
  ('Ejido 20 de Noviembre', 'ejido', 'Ejidos', 25.78897, -103.15144, null, 'OSM'),
  ('El Abuelo', 'ejido', 'Ejidos', 25.75303, -103.02891, null, 'INEGI'),
  ('El Amparo', 'ejido', 'Ejidos', 25.79646, -102.95967, null, 'INEGI'),
  ('El Cairo', 'ejido', 'Ejidos', 25.77755, -102.97851, '27960', 'INEGI+SEPOMEX'),
  ('El Cardenche (Fidel García Moreno)', 'ejido', 'Ejidos', 25.71963, -102.99883, null, 'INEGI'),
  ('El Chubasco', 'ejido', 'Ejidos', 25.76678, -103.15405, null, 'INEGI'),
  ('El Colorado', 'ejido', 'Ejidos', 25.70531, -102.90622, null, 'INEGI'),
  ('El Cosaco', 'ejido', 'Ejidos', 25.84799, -103.11571, '27943', 'SEPOMEX'),
  ('El Cristo', 'ejido', 'Ejidos', 25.78566, -103.09348, null, 'INEGI'),
  ('El Cuatro', 'ejido', 'Ejidos', 25.80826, -103.20540, null, 'INEGI'),
  ('El Culto de Luchanas', 'ejido', 'Ejidos', 25.79753, -103.19259, null, 'INEGI'),
  ('El Destino de Abajo de San Isidro', 'ejido', 'Ejidos', 25.81095, -102.99094, '27953', 'SEPOMEX'),
  ('El Dorado', 'ejido', 'Ejidos', 25.71031, -102.91107, null, 'INEGI'),
  ('El Doscientos', 'ejido', 'Ejidos', 26.22023, -102.71970, null, 'INEGI'),
  ('El Engaño', 'ejido', 'Ejidos', 25.76685, -103.08099, null, 'INEGI'),
  ('El Estribo', 'ejido', 'Ejidos', 25.84288, -103.10612, '27943', 'INEGI+SEPOMEX'),
  ('El Gatuño', 'ejido', 'Ejidos', 25.74452, -103.17606, '27948', 'INEGI+SEPOMEX'),
  ('El Girasol', 'ejido', 'Ejidos', 25.73118, -103.06851, null, 'INEGI'),
  ('El Huizache', 'ejido', 'Ejidos', 25.76835, -103.08834, null, 'INEGI'),
  ('El Mezquite', 'ejido', 'Ejidos', 26.37339, -102.62198, '27975', 'INEGI+SEPOMEX'),
  ('El Milagro', 'ejido', 'Ejidos', 25.72197, -103.00528, null, 'INEGI'),
  ('El Nilo', 'ejido', 'Ejidos', 25.73390, -102.94404, '27970', 'INEGI+OSM+SEPOMEX'),
  ('El Papalote', 'ejido', 'Ejidos', 26.47876, -102.52380, null, 'INEGI'),
  ('El Pilón', 'ejido', 'Ejidos', 25.70341, -103.04532, null, 'INEGI'),
  ('El Pinto', 'ejido', 'Ejidos', 26.24301, -102.79816, '27965', 'INEGI+SEPOMEX'),
  ('El Porvenir (El Siete)', 'ejido', 'Ejidos', 25.75221, -103.03422, '27958', 'SEPOMEX'),
  ('El Porvenir de Abajo', 'ejido', 'Ejidos', 25.78676, -102.95763, '27960', 'INEGI+OSM+SEPOMEX'),
  ('El Puente Colgante (Ernesto López Chavarría)', 'ejido', 'Ejidos', 25.69383, -103.03382, null, 'INEGI'),
  ('El Quitito [Granja]', 'ejido', 'Ejidos', 25.85493, -103.20579, null, 'INEGI'),
  ('El Ranchito (El Faro)', 'ejido', 'Ejidos', 25.81992, -103.09936, '27943', 'INEGI+SEPOMEX'),
  ('El Rayo', 'ejido', 'Ejidos', 26.23244, -102.79585, '27965', 'INEGI+OSM+SEPOMEX'),
  ('El Retiro', 'ejido', 'Ejidos', 25.82873, -103.13029, '27943', 'INEGI+OSM+SEPOMEX'),
  ('El Retiro Viejo', 'ejido', 'Ejidos', 25.72008, -103.08498, '27957', 'INEGI+SEPOMEX'),
  ('El Salvador', 'ejido', 'Ejidos', 25.75709, -102.94531, null, 'INEGI'),
  ('El Tajito', 'ejido', 'Ejidos', 25.75359, -103.00535, null, 'INEGI'),
  ('El Tapón de Mora (José Carlos Flores Padilla)', 'ejido', 'Ejidos', 25.75605, -103.04169, null, 'INEGI'),
  ('El Triángulo', 'ejido', 'Ejidos', 25.69081, -103.04275, '27954', 'INEGI+SEPOMEX'),
  ('El Triángulo (Vicente Vázquez Ontiveros)', 'ejido', 'Ejidos', 25.79848, -103.11849, null, 'INEGI'),
  ('El Tronconal', 'ejido', 'Ejidos', 25.79222, -103.07954, null, 'INEGI'),
  ('El Venado', 'ejido', 'Ejidos', 25.72475, -103.03758, '27958', 'INEGI+SEPOMEX'),
  ('El Áncora (La Independencia)', 'ejido', 'Ejidos', 25.78664, -102.95878, '27960', 'INEGI+SEPOMEX'),
  ('Emiliano Zapata (Albia)', 'ejido', 'Ejidos', 25.85522, -103.17715, '27948', 'INEGI+SEPOMEX'),
  ('Emiliano Zapata (Las Jaulas)', 'ejido', 'Ejidos', 25.76278, -103.16156, null, 'INEGI'),
  ('Ernesto Rendón', 'ejido', 'Ejidos', 25.72266, -102.92043, null, 'INEGI'),
  ('Esteban Sergio Rodríguez Lira', 'ejido', 'Ejidos', 25.77247, -103.11657, null, 'INEGI'),
  ('Estrellita del Norte (El Retiro Nuevo)', 'ejido', 'Ejidos', 25.71986, -103.07865, null, 'INEGI'),
  ('Estrellita del Norte (Santa María)', 'ejido', 'Ejidos', 25.70652, -103.03909, '27958', 'INEGI+SEPOMEX'),
  ('Faustino Palomo', 'ejido', 'Ejidos', 25.77667, -102.99552, null, 'INEGI'),
  ('Flores Magón', 'ejido', 'Ejidos', 25.77133, -103.04851, '27953', 'INEGI+OSM+SEPOMEX'),
  ('Fraba [Lácteos]', 'ejido', 'Ejidos', null, null, '27944', 'SEPOMEX'),
  ('Frontera', 'ejido', 'Ejidos', 25.69552, -102.94166, '27970', 'INEGI+OSM+SEPOMEX'),
  ('Félix Ramírez (Gavilanes)', 'ejido', 'Ejidos', 25.95452, -103.12410, '27946', 'INEGI+OSM+SEPOMEX'),
  ('Gabino Vázquez (Begoña)', 'ejido', 'Ejidos', 25.89129, -103.18129, '27946', 'INEGI+SEPOMEX'),
  ('Gabriel Esquivel (San Miguel)', 'ejido', 'Ejidos', 25.68914, -102.95273, null, 'INEGI'),
  ('Gatas Mochas', 'ejido', 'Ejidos', 25.70925, -103.05045, '27958', 'INEGI+SEPOMEX'),
  ('Gerardo Gámez', 'ejido', 'Ejidos', 25.77653, -102.98739, null, 'INEGI'),
  ('Gonzalo Ferniza Moreno', 'ejido', 'Ejidos', null, null, '27953', 'SEPOMEX'),
  ('Gregorio Mancillas Hernández (La Manga)', 'ejido', 'Ejidos', null, null, '27953', 'SEPOMEX'),
  ('Guadalupe Almaraz', 'ejido', 'Ejidos', null, null, '27944', 'SEPOMEX'),
  ('Guadalupe Ramírez', 'ejido', 'Ejidos', 25.76686, -103.19064, null, 'INEGI'),
  ('Gustavo Ortiz Vázquez', 'ejido', 'Ejidos', 25.75242, -103.00519, null, 'INEGI'),
  ('Heriberto Díaz Hernández', 'ejido', 'Ejidos', 25.81237, -103.10705, null, 'INEGI'),
  ('Héctor Chapa', 'ejido', 'Ejidos', 25.75196, -103.05180, null, 'INEGI'),
  ('Héctor Rodríguez Prado', 'ejido', 'Ejidos', 25.75248, -103.17824, null, 'INEGI'),
  ('Ignacio Martínez Jaigar', 'ejido', 'Ejidos', 25.74353, -103.15074, null, 'INEGI'),
  ('Ignacio Zaragoza', 'ejido', 'Ejidos', 25.70175, -102.97522, '27955', 'INEGI+OSM+SEPOMEX'),
  ('José Díaz Rodríguez (Ejido Doroteo Arango)', 'ejido', 'Ejidos', null, null, '27953', 'SEPOMEX'),
  ('José Francisco Macillas Granados', 'ejido', 'Ejidos', 25.79141, -103.04594, null, 'INEGI'),
  ('José Manuel Atilano Vázquez', 'ejido', 'Ejidos', 25.69369, -102.90507, null, 'INEGI'),
  ('José Medina Martínez', 'ejido', 'Ejidos', 25.76569, -103.04845, null, 'INEGI'),
  ('José Ovalle', 'ejido', 'Ejidos', 25.71644, -102.97540, null, 'INEGI'),
  ('Juan Antonio Sánchez Guzmán', 'ejido', 'Ejidos', 25.72212, -103.03816, null, 'INEGI'),
  ('La Abrileña (Cristina Díaz Nuñez)', 'ejido', 'Ejidos', 25.75376, -103.02311, null, 'INEGI'),
  ('La América', 'ejido', 'Ejidos', 25.77405, -102.99387, null, 'INEGI'),
  ('La Asunción (La Chona)', 'ejido', 'Ejidos', null, null, '27946', 'SEPOMEX'),
  ('La Batalla', 'ejido', 'Ejidos', 25.72547, -103.02952, null, 'INEGI'),
  ('La Candelaria', 'ejido', 'Ejidos', 26.17950, -102.74160, '27974', 'INEGI+SEPOMEX'),
  ('La Carolina (La Nueva Carolina)', 'ejido', 'Ejidos', 25.80266, -103.00089, '27953', 'INEGI+OSM+SEPOMEX'),
  ('La Casa de la Noria', 'ejido', 'Ejidos', 25.72962, -103.07772, '27958', 'SEPOMEX'),
  ('La Caseta (Cuarenta y Dos)', 'ejido', 'Ejidos', 25.75697, -103.19707, null, 'INEGI'),
  ('La Caseta (Wenceslao Venegas Cisneros)', 'ejido', 'Ejidos', 25.69487, -103.03144, null, 'INEGI'),
  ('La Ciudadela (El Eucalipto)', 'ejido', 'Ejidos', 25.72909, -103.02471, '27958', 'SEPOMEX'),
  ('La Cuchilla (Mi Tierra)', 'ejido', 'Ejidos', 25.62537, -102.87412, null, 'INEGI+OSM'),
  ('La Encantada (Carlos Sifuentes Ugalde)', 'ejido', 'Ejidos', 25.74367, -102.94119, '27970', 'INEGI+SEPOMEX'),
  ('La Escondida [Granja]', 'ejido', 'Ejidos', null, null, '27954', 'SEPOMEX'),
  ('La Esperanza', 'ejido', 'Ejidos', 25.73825, -102.99450, null, 'INEGI'),
  ('La Estrella y la Barca', 'ejido', 'Ejidos', null, null, '27953', 'SEPOMEX'),
  ('La Fe', 'ejido', 'Ejidos', 25.84795, -103.20056, '27954', 'INEGI+OSM+SEPOMEX'),
  ('La Fe (cerca de La Pentalfa)', 'ejido', 'Ejidos', 25.70553, -103.02787, null, 'INEGI'),
  ('La Gloria', 'ejido', 'Ejidos', 25.70934, -102.92756, null, 'INEGI'),
  ('La Ilusión', 'ejido', 'Ejidos', 25.72712, -102.97775, null, 'INEGI'),
  ('La Lucecita (La Luz Nueva)', 'ejido', 'Ejidos', 25.70783, -102.91642, '27970', 'INEGI+SEPOMEX'),
  ('La Lucesita', 'ejido', 'Ejidos', 25.70797, -102.91581, null, 'OSM'),
  ('La Luz (La Luz Vieja)', 'ejido', 'Ejidos', 25.74601, -102.93902, '27970', 'INEGI+SEPOMEX'),
  ('La Maceta', 'ejido', 'Ejidos', 25.70702, -103.02754, null, 'INEGI'),
  ('La Margarita del Norte', 'ejido', 'Ejidos', 26.47574, -102.85715, null, 'OSM'),
  ('La Noria', 'ejido', 'Ejidos', 25.72622, -103.06025, null, 'INEGI'),
  ('La Noria Número Uno (Lázaro Cárdenas)', 'ejido', 'Ejidos', 25.76889, -103.17901, null, 'INEGI'),
  ('La Noria de Progreso', 'ejido', 'Ejidos', 25.72183, -103.11823, '27957', 'SEPOMEX'),
  ('La Noria del Cuatro', 'ejido', 'Ejidos', 25.78258, -103.04875, null, 'INEGI'),
  ('La Palma', 'ejido', 'Ejidos', 25.86020, -103.17643, '27945', 'INEGI+SEPOMEX'),
  ('La Pentalfa', 'ejido', 'Ejidos', 25.70492, -103.02742, '27954', 'INEGI+SEPOMEX'),
  ('La Reforma (Los Pinabetes)', 'ejido', 'Ejidos', null, null, '27958', 'SEPOMEX'),
  ('La Sauceda', 'ejido', 'Ejidos', 25.77677, -102.95241, null, 'INEGI'),
  ('La Vega', 'ejido', 'Ejidos', 25.67907, -102.96302, '27955', 'SEPOMEX'),
  ('La Vega de los Gatos', 'ejido', 'Ejidos', 25.76193, -103.04814, null, 'INEGI'),
  ('La Victoria', 'ejido', 'Ejidos', 25.86454, -103.17714, '27945', 'INEGI+OSM+SEPOMEX'),
  ('La Viña (Arturo Wong)', 'ejido', 'Ejidos', 25.78804, -102.95890, null, 'INEGI'),
  ('La Ximena', 'ejido', 'Ejidos', 25.74999, -103.01605, null, 'INEGI'),
  ('Lagos de Moreno (Ampueros)', 'ejido', 'Ejidos', 25.91563, -103.13781, '27946', 'INEGI+OSM+SEPOMEX'),
  ('Las Carretas', 'ejido', 'Ejidos', 25.80905, -103.16061, '27944', 'SEPOMEX'),
  ('Las Galeras', 'ejido', 'Ejidos', 25.70095, -103.08308, null, 'INEGI'),
  ('Las Galeras (San Patricio Número Uno)', 'ejido', 'Ejidos', 25.66006, -102.94329, null, 'INEGI'),
  ('Las Margaritas', 'ejido', 'Ejidos', 25.78563, -102.97862, '27960', 'INEGI+SEPOMEX'),
  ('Las Mercedes [Agrícola]', 'ejido', 'Ejidos', 25.68594, -103.00249, '27955', 'SEPOMEX'),
  ('Las Moras', 'ejido', 'Ejidos', 25.71881, -102.99836, null, 'INEGI'),
  ('Las Pistolas', 'ejido', 'Ejidos', 25.77628, -102.95772, '27960', 'SEPOMEX'),
  ('Las Playas', 'ejido', 'Ejidos', 25.70742, -102.92250, null, 'INEGI'),
  ('Las Tres Playas', 'ejido', 'Ejidos', 25.70694, -102.92222, null, 'INEGI'),
  ('Las Valentinas', 'ejido', 'Ejidos', 25.73872, -102.99154, null, 'INEGI'),
  ('Los Arenales', 'ejido', 'Ejidos', 25.75828, -103.12752, '27957', 'SEPOMEX'),
  ('Los Aviones', 'ejido', 'Ejidos', 25.66947, -102.93154, null, 'INEGI'),
  ('Los Canelos', 'ejido', 'Ejidos', 25.73164, -102.94700, null, 'INEGI'),
  ('Los Compadres', 'ejido', 'Ejidos', null, null, '27953', 'SEPOMEX'),
  ('Los Dos Potrillos (José Guadalupe Martínez)', 'ejido', 'Ejidos', 25.75930, -103.04369, null, 'INEGI'),
  ('Los Gatos', 'ejido', 'Ejidos', 25.77420, -103.10250, null, 'INEGI'),
  ('Los Hidalgos', 'ejido', 'Ejidos', 25.83013, -103.07915, null, 'INEGI'),
  ('Los Nietos [Granja]', 'ejido', 'Ejidos', 25.72194, -103.00020, null, 'INEGI'),
  ('Los Novillos', 'ejido', 'Ejidos', 26.21406, -102.72402, null, 'INEGI'),
  ('Los Pinos', 'ejido', 'Ejidos', 25.70486, -103.03879, null, 'INEGI'),
  ('Los Pinos (cerca de El Cardenche (Fidel García Moreno))', 'ejido', 'Ejidos', 25.71918, -103.00138, null, 'INEGI'),
  ('Los Rebeldes', 'ejido', 'Ejidos', 25.72926, -103.09473, '27957', 'SEPOMEX'),
  ('Los Rosales', 'ejido', 'Ejidos', 25.71012, -103.04393, null, 'INEGI'),
  ('Los Veteranos', 'ejido', 'Ejidos', 25.77269, -103.16963, null, 'INEGI'),
  ('Luchana', 'ejido', 'Ejidos', 25.79039, -103.19483, '27948', 'INEGI+OSM+SEPOMEX'),
  ('Lucía Rodríguez Gress', 'ejido', 'Ejidos', 25.78751, -103.18603, null, 'INEGI'),
  ('Luis Barboza Jiménez', 'ejido', 'Ejidos', 25.67469, -102.97869, null, 'INEGI'),
  ('Lázaro Cárdenas (Dolores)', 'ejido', 'Ejidos', 25.76268, -103.18659, '27948', 'INEGI+OSM+SEPOMEX'),
  ('Magdalena Rosales', 'ejido', 'Ejidos', 25.78120, -102.97814, null, 'INEGI'),
  ('Mala Noche', 'ejido', 'Ejidos', 25.94518, -102.36934, null, 'OSM'),
  ('Mala Noche y Arracadas', 'ejido', 'Ejidos', 25.94524, -102.36958, '27976', 'INEGI+SEPOMEX'),
  ('Manuel Samaniego Aguilar', 'ejido', 'Ejidos', 25.77114, -103.10996, null, 'INEGI'),
  ('Maravillas', 'ejido', 'Ejidos', 25.87950, -103.15501, '27943', 'SEPOMEX'),
  ('Margarita del Norte', 'ejido', 'Ejidos', 26.47554, -102.85688, '27966', 'INEGI+SEPOMEX'),
  ('Mario Moreno', 'ejido', 'Ejidos', 25.79435, -103.08952, null, 'INEGI'),
  ('Marte', 'ejido', 'Ejidos', 25.86901, -103.13091, '27943', 'INEGI+SEPOMEX'),
  ('Martha García Sánchez', 'ejido', 'Ejidos', 25.62528, -102.88078, null, 'INEGI'),
  ('Martín Medina Hernández', 'ejido', 'Ejidos', 25.76638, -103.04836, null, 'INEGI'),
  ('María Manuela Villarreal Solís', 'ejido', 'Ejidos', 25.70477, -103.03827, null, 'INEGI'),
  ('Mayrán', 'ejido', 'Ejidos', 25.67198, -102.84152, '27970', 'INEGI+OSM+SEPOMEX'),
  ('Menfis', 'ejido', 'Ejidos', 25.75104, -102.96279, '27970', 'INEGI+SEPOMEX'),
  ('Milán', 'ejido', 'Ejidos', 25.67455, -102.93522, null, 'INEGI'),
  ('Mitla', 'ejido', 'Ejidos', 25.88236, -103.12539, '27943', 'INEGI+SEPOMEX'),
  ('Moctezuma Rodríguez Rodríguez (Hermanos Rodríguez)', 'ejido', 'Ejidos', 25.73706, -102.94644, null, 'INEGI'),
  ('Montevideo', 'ejido', 'Ejidos', 25.75759, -102.96770, null, 'INEGI'),
  ('Morelos y Pavón', 'ejido', 'Ejidos', 25.74079, -103.05930, '27958', 'SEPOMEX'),
  ('Noria Algorta Número 2', 'ejido', 'Ejidos', 25.80646, -103.17187, '27944', 'SEPOMEX'),
  ('Noria Algorta Número 3', 'ejido', 'Ejidos', 25.80841, -103.18539, '27944', 'INEGI+SEPOMEX'),
  ('Noria Doroteo Arango', 'ejido', 'Ejidos', null, null, '27953', 'SEPOMEX'),
  ('Noria San Luis', 'ejido', 'Ejidos', 25.79368, -103.10542, null, 'INEGI'),
  ('Noria Sector Dos B Concordia', 'ejido', 'Ejidos', null, null, '27953', 'SEPOMEX'),
  ('Noria Sector Tres Lázaro Dos', 'ejido', 'Ejidos', 25.75482, -103.18735, null, 'INEGI'),
  ('Noria Tres', 'ejido', 'Ejidos', 25.79863, -103.10322, null, 'INEGI'),
  ('Noria de Tacubaya', 'ejido', 'Ejidos', 25.69574, -103.05577, null, 'INEGI'),
  ('Noria la Fe', 'ejido', 'Ejidos', 25.85369, -103.21685, null, 'INEGI'),
  ('Nueva Candelaria', 'ejido', 'Ejidos', 25.72092, -102.95845, '27975', 'INEGI+OSM+SEPOMEX'),
  ('Nueva Victoria', 'ejido', 'Ejidos', 26.43611, -102.78743, '27967', 'INEGI+OSM+SEPOMEX'),
  ('Nuevo Delicias', 'ejido', 'Ejidos', 26.22807, -102.79616, '27965', 'INEGI+OSM+SEPOMEX'),
  ('Nuevo Mundo', 'ejido', 'Ejidos', 25.94964, -103.19034, '27945', 'INEGI+OSM+SEPOMEX'),
  ('Nuevo San Juan Bautista', 'ejido', 'Ejidos', 25.65451, -102.97158, '27955', 'INEGI+SEPOMEX'),
  ('Nuevo San Pedro (La Puerta)', 'ejido', 'Ejidos', 26.42191, -102.56124, '27975', 'SEPOMEX'),
  ('Panamá', 'ejido', 'Ejidos', 25.72849, -103.01471, '27954', 'INEGI+SEPOMEX'),
  ('Parcela Uno de Aquiles Serdán', 'ejido', 'Ejidos', 25.77740, -103.15283, '27948', 'INEGI+SEPOMEX'),
  ('Pascuala Alemán', 'ejido', 'Ejidos', 25.77886, -103.09998, null, 'INEGI'),
  ('Patrocinio', 'ejido', 'Ejidos', 25.78478, -102.95670, '27960', 'INEGI+OSM+SEPOMEX'),
  ('Pequeña Lote Cuatro Concordia', 'ejido', 'Ejidos', 25.81433, -103.10114, '27943', 'SEPOMEX'),
  ('Pequeña Propiedad Santo Tomás (La Purcell)', 'ejido', 'Ejidos', null, null, '27958', 'SEPOMEX'),
  ('Pequeña Propiedad Urquizo', 'ejido', 'Ejidos', 25.76458, -103.13875, '27957', 'SEPOMEX'),
  ('Pequeña Santa Mónica', 'ejido', 'Ejidos', null, null, '27948', 'SEPOMEX'),
  ('Pequeña de Urquizo', 'ejido', 'Ejidos', 25.77386, -103.13763, null, 'INEGI'),
  ('Pista Santa Anita', 'ejido', 'Ejidos', 25.76014, -102.96150, null, 'INEGI'),
  ('Pista el Patrocinio', 'ejido', 'Ejidos', 25.77720, -102.95914, null, 'INEGI'),
  ('Platino (Javier Rodríguez)', 'ejido', 'Ejidos', 25.74503, -103.01382, null, 'INEGI'),
  ('Presa de Cleto', 'ejido', 'Ejidos', 25.69122, -102.90421, '27970', 'INEGI+OSM+SEPOMEX'),
  ('Presa de Guadalupe (Vida Nueva)', 'ejido', 'Ejidos', 25.75748, -103.22083, '27948', 'INEGI+OSM+SEPOMEX'),
  ('Primero de Mayo (Algorta)', 'ejido', 'Ejidos', 25.81806, -103.16826, '27944', 'INEGI+OSM+SEPOMEX'),
  ('Progreso', 'ejido', 'Ejidos', 25.71642, -103.11073, '27957', 'INEGI+OSM+SEPOMEX'),
  ('Purísima de Rubio', 'ejido', 'Ejidos', 25.94469, -103.14234, '27947', 'INEGI+SEPOMEX'),
  ('Quinta Azul', 'ejido', 'Ejidos', 25.78973, -103.10176, null, 'INEGI'),
  ('Rafael Padilla Medina (El Olmo)', 'ejido', 'Ejidos', 25.76088, -103.04332, '27953', 'SEPOMEX'),
  ('Raúl Flores Quistian', 'ejido', 'Ejidos', 25.72860, -102.96031, null, 'INEGI'),
  ('Raúl Rivera Rodríguez', 'ejido', 'Ejidos', 25.74336, -103.01024, null, 'INEGI'),
  ('Reynosa', 'ejido', 'Ejidos', 25.72691, -103.03234, '27958', 'INEGI+OSM+SEPOMEX'),
  ('Reynosa Chico', 'ejido', 'Ejidos', 25.74564, -103.04822, null, 'INEGI'),
  ('Reynosa Chico (María de Jesús Balderas Martínez)', 'ejido', 'Ejidos', 25.72731, -103.02774, null, 'INEGI'),
  ('Ricardo Flores Magón', 'ejido', 'Ejidos', 25.81839, -103.05466, '27943', 'INEGI+SEPOMEX'),
  ('Rincón de García (Rincón de García Chacón)', 'ejido', 'Ejidos', 26.14195, -102.04506, '27977', 'INEGI+SEPOMEX'),
  ('Rodolfo Picasso', 'ejido', 'Ejidos', 25.79062, -103.00104, null, 'INEGI'),
  ('Salomé Becerra Hernández', 'ejido', 'Ejidos', 25.72815, -102.97277, null, 'INEGI'),
  ('Salvador Soria Agüero', 'ejido', 'Ejidos', 25.76292, -103.19296, null, 'INEGI'),
  ('San Agustín', 'ejido', 'Ejidos', 25.70819, -103.00279, '27954', 'INEGI+SEPOMEX'),
  ('San Alberto', 'ejido', 'Ejidos', null, null, '27946', 'SEPOMEX'),
  ('San Alberto la Herradura (Archandas)', 'ejido', 'Ejidos', 25.91660, -103.12966, '27946', 'INEGI+SEPOMEX'),
  ('San Antonio de Gurza', 'ejido', 'Ejidos', 25.76972, -103.05354, '27953', 'INEGI+SEPOMEX'),
  ('San Armando (Doña Julia)', 'ejido', 'Ejidos', 25.79578, -102.95141, null, 'INEGI'),
  ('San Carlos', 'ejido', 'Ejidos', 25.97108, -103.13095, '27953', 'INEGI+SEPOMEX'),
  ('San Carlos de la Fe', 'ejido', 'Ejidos', 25.89873, -103.20473, '27945', 'INEGI+SEPOMEX'),
  ('San Esteban de Abajo', 'ejido', 'Ejidos', 25.70829, -103.00005, '27954', 'INEGI+OSM+SEPOMEX'),
  ('San Felipe (San Felipe de Purcell)', 'ejido', 'Ejidos', 25.67610, -102.97728, '27955', 'INEGI+OSM+SEPOMEX'),
  ('San Francisco', 'ejido', 'Ejidos', 25.74189, -103.13832, '27954', 'SEPOMEX'),
  ('San Francisco de Arriba', 'ejido', 'Ejidos', 25.75099, -103.15863, '27957', 'INEGI+OSM+SEPOMEX'),
  ('San Francisco de Gurza (Santa Rosa)', 'ejido', 'Ejidos', 25.79555, -103.08663, '27953', 'INEGI+SEPOMEX'),
  ('San Francisco de la Fe', 'ejido', 'Ejidos', 25.87062, -103.21460, '27944', 'INEGI+OSM+SEPOMEX'),
  ('San Francisco del Valle', 'ejido', 'Ejidos', 26.32784, -102.82643, '27966', 'INEGI+OSM+SEPOMEX'),
  ('San Ignacio', 'ejido', 'Ejidos', 25.73708, -103.08978, '27958', 'INEGI+OSM+SEPOMEX'),
  ('San Ignacio Dos', 'ejido', 'Ejidos', 25.75428, -103.10260, '27957', 'SEPOMEX'),
  ('San Ignacio [Establo]', 'ejido', 'Ejidos', 25.73947, -103.09707, '27957', 'INEGI+SEPOMEX'),
  ('San Isidro', 'ejido', 'Ejidos', 25.79534, -102.98853, null, 'INEGI'),
  ('San Isidro (El Jacalón)', 'ejido', 'Ejidos', 25.79652, -102.97973, '27960', 'INEGI+SEPOMEX'),
  ('San Judas', 'ejido', 'Ejidos', 25.78416, -103.11894, null, 'INEGI'),
  ('San Lorenzo', 'ejido', 'Ejidos', 25.72402, -103.15503, '27957', 'INEGI+OSM+SEPOMEX'),
  ('San Luis de Gurza', 'ejido', 'Ejidos', null, null, '27950', 'SEPOMEX'),
  ('San Marcos', 'ejido', 'Ejidos', 25.66780, -103.00789, '27955', 'INEGI+OSM+SEPOMEX'),
  ('San Miguel', 'ejido', 'Ejidos', 25.69971, -102.94881, '27970', 'INEGI+OSM+SEPOMEX'),
  ('San Nicolás', 'ejido', 'Ejidos', 25.71366, -102.79267, '27970', 'INEGI+SEPOMEX'),
  ('San Pablo', 'ejido', 'Ejidos', 25.72946, -103.07367, '27958', 'INEGI+OSM+SEPOMEX'),
  ('San Patricio', 'ejido', 'Ejidos', 25.65370, -102.94703, '27955', 'INEGI+SEPOMEX'),
  ('San Pedro (José Ruiz Velázquez)', 'ejido', 'Ejidos', 25.72388, -103.01353, '27954', 'SEPOMEX'),
  ('San Rafael de Abajo', 'ejido', 'Ejidos', 25.66029, -103.00791, '27955', 'INEGI+SEPOMEX'),
  ('San Rafael de Arriba', 'ejido', 'Ejidos', 25.88006, -103.13382, '27944', 'INEGI+OSM+SEPOMEX'),
  ('San Roque', 'ejido', 'Ejidos', 25.77218, -102.96969, '27960', 'INEGI+SEPOMEX'),
  ('San Roque 2', 'ejido', 'Ejidos', 25.77637, -102.97618, '27960', 'SEPOMEX'),
  ('San Salvador', 'ejido', 'Ejidos', 25.69388, -102.95956, null, 'INEGI'),
  ('San Salvador (El Despepite)', 'ejido', 'Ejidos', 25.69806, -102.95567, null, 'INEGI'),
  ('Santa Alicia [Establo]', 'ejido', 'Ejidos', null, null, '27954', 'SEPOMEX'),
  ('Santa Ana (Santa Ana de Arriba)', 'ejido', 'Ejidos', 25.91155, -103.17115, '27945', 'INEGI+OSM+SEPOMEX'),
  ('Santa Anita', 'ejido', 'Ejidos', 25.76294, -102.94578, '27960', 'SEPOMEX'),
  ('Santa Anita Medio Lote (Gabriel Díaz López)', 'ejido', 'Ejidos', 25.76363, -102.95716, '27960', 'INEGI+SEPOMEX'),
  ('Santa Anita Uno (El Jacalón)', 'ejido', 'Ejidos', 25.77303, -102.93046, null, 'INEGI'),
  ('Santa Barbara', 'ejido', 'Ejidos', 25.76545, -103.14976, null, 'INEGI'),
  ('Santa Brígida', 'ejido', 'Ejidos', 25.71025, -103.08394, '27958', 'INEGI+OSM+SEPOMEX'),
  ('Santa Bárbara', 'ejido', 'Ejidos', 25.78399, -103.07107, null, 'INEGI'),
  ('Santa Elena', 'ejido', 'Ejidos', 25.69225, -103.03059, '27954', 'INEGI+OSM+SEPOMEX'),
  ('Santa Eulalia', 'ejido', 'Ejidos', 25.69940, -103.11517, '27957', 'INEGI+OSM+SEPOMEX'),
  ('Santa Julia', 'ejido', 'Ejidos', 25.75751, -103.02326, null, 'INEGI'),
  ('Santa María', 'ejido', 'Ejidos', 25.80449, -102.97146, '27960', 'INEGI+SEPOMEX'),
  ('Santa Mónica', 'ejido', 'Ejidos', 25.73769, -103.19991, '27948', 'INEGI+SEPOMEX'),
  ('Santa Rita', 'ejido', 'Ejidos', 25.68443, -102.80996, '27970', 'INEGI+SEPOMEX'),
  ('Santa Sofía (Sofía de Abajo)', 'ejido', 'Ejidos', 25.65183, -102.96036, '27955', 'INEGI+SEPOMEX'),
  ('Santa Teresa', 'ejido', 'Ejidos', null, null, '27948', 'SEPOMEX'),
  ('Santa Teresita de Jesús', 'ejido', 'Ejidos', null, null, '27953', 'SEPOMEX'),
  ('Santiago', 'ejido', 'Ejidos', 25.66636, -103.04433, '27956', 'INEGI+OSM+SEPOMEX'),
  ('Santo Niño', 'ejido', 'Ejidos', 25.70019, -102.91476, '27970', 'INEGI+SEPOMEX'),
  ('Santo Tomás', 'ejido', 'Ejidos', 25.71583, -103.05800, '27958', 'INEGI+SEPOMEX'),
  ('Santo Tomás (cerca de Las Galeras)', 'ejido', 'Ejidos', 25.69895, -103.08073, null, 'INEGI'),
  ('Segundo Santa Anita', 'ejido', 'Ejidos', 25.77645, -102.94731, null, 'INEGI'),
  ('Sergio Mendoza Almaraz', 'ejido', 'Ejidos', 25.80308, -103.10445, null, 'INEGI'),
  ('Sergio Wong Lozano', 'ejido', 'Ejidos', 25.79553, -102.95676, null, 'INEGI'),
  ('Silvia Najera Esquivel', 'ejido', 'Ejidos', 25.78765, -103.00443, null, 'INEGI'),
  ('Sociedad López Mateos', 'ejido', 'Ejidos', 25.79770, -103.20576, null, 'INEGI'),
  ('Sofía de Arriba', 'ejido', 'Ejidos', 25.94019, -103.15365, '27945', 'INEGI+OSM+SEPOMEX'),
  ('Tacuba', 'ejido', 'Ejidos', 25.72625, -102.96329, '27954', 'INEGI+OSM+SEPOMEX'),
  ('Tacubaya', 'ejido', 'Ejidos', 25.68393, -103.06770, '27954', 'INEGI+OSM+SEPOMEX'),
  ('Tacubaya Uno (San José de los Álamos)', 'ejido', 'Ejidos', 25.67853, -103.07032, '27956', 'SEPOMEX'),
  ('Tapón de Mora', 'ejido', 'Ejidos', 25.75340, -103.03606, null, 'INEGI'),
  ('Tebas', 'ejido', 'Ejidos', 25.73003, -102.94524, '27970', 'SEPOMEX'),
  ('Tebas y Palmira', 'ejido', 'Ejidos', 25.72984, -102.94788, '27970', 'INEGI+OSM+SEPOMEX'),
  ('Tres Amigos', 'ejido', 'Ejidos', 25.73767, -103.06870, null, 'INEGI'),
  ('Tres Estrellas', 'ejido', 'Ejidos', 25.93211, -103.15775, '27948', 'INEGI+SEPOMEX'),
  ('Urquizo', 'ejido', 'Ejidos', null, null, '27950', 'SEPOMEX'),
  ('Vega Larga', 'ejido', 'Ejidos', 25.88334, -103.20023, '27945', 'INEGI+OSM+SEPOMEX'),
  ('Vega Tres', 'ejido', 'Ejidos', 25.89873, -103.19721, null, 'INEGI'),
  ('Veinte de Noviembre (Santa Lucía)', 'ejido', 'Ejidos', 25.78966, -103.15057, '27953', 'INEGI+SEPOMEX'),
  ('Venus Dos', 'ejido', 'Ejidos', 25.86709, -103.13456, null, 'INEGI'),
  ('Vicente Guerrero', 'ejido', 'Ejidos', null, null, '27944', 'SEPOMEX'),
  ('Vida Nueva (Las Palmas)', 'ejido', 'Ejidos', 25.76745, -103.19206, '27948', 'INEGI+SEPOMEX'),
  ('Vida Nueva Uno', 'ejido', 'Ejidos', 25.77187, -103.19129, '27948', 'INEGI+SEPOMEX'),
  ('Vigo (Bella Vista)', 'ejido', 'Ejidos', 25.89424, -103.14096, '27946', 'SEPOMEX')
) as v(nombre, tipo, zona, lat, lng, cp, fuente)
join public.zonas z on z.nombre = v.zona
on conflict (nombre, tipo) do update
  set zona_id       = excluded.zona_id,
      centro        = excluded.centro,
      codigo_postal = excluded.codigo_postal,
      fuente        = excluded.fuente,
      activa        = true;

create index localidades_centro_idx on public.localidades using gist (centro);

-- ---------- Colonia escrita por el ciudadano ----------
alter table public.reportes
  add column localidad_texto text
    check (localidad_texto is null or char_length(btrim(localidad_texto)) between 3 and 120);
comment on column public.reportes.localidad_texto is 'Colonia o ejido que escribió el ciudadano porque no estaba en la lista.';

alter table public.reportes drop constraint reporte_con_ubicacion;
alter table public.reportes add constraint reporte_con_ubicacion
  check (ubicacion is not null or localidad_id is not null or localidad_texto is not null);

-- ---------- Canalización: solo localidades activas ----------
create or replace function public.canalizar_reporte()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_zona smallint;
begin
  if new.localidad_id is null and new.ubicacion is not null then
    select l.id into new.localidad_id
    from public.localidades l
    where l.activa
      and l.centro is not null
      and extensions.st_dwithin(l.centro, new.ubicacion, 5000)
    order by extensions.st_distance(l.centro, new.ubicacion)
    limit 1;
  end if;

  if new.localidad_id is not null then
    select l.zona_id into v_zona from public.localidades l where l.id = new.localidad_id;
  end if;

  new.dependencia_id := coalesce(
    (select r.dependencia_id from public.reglas_canalizacion r
      where r.categoria_id = new.categoria_id and r.zona_id = v_zona),
    (select c.dependencia_id from public.categorias c where c.id = new.categoria_id)
  );
  return new;
end;
$$;

-- ---------- crear_reporte con colonia escrita ----------
-- Cambia la lista de parámetros, por eso se borra la versión de 0005 y se crea de nuevo.
drop function public.crear_reporte(uuid, smallint, text, text[], integer, double precision, double precision, integer, text);

create function public.crear_reporte(
  p_clave_envio     uuid,
  p_categoria_id    smallint,
  p_descripcion     text,
  p_fotos           text[],
  p_localidad_id    integer default null,
  p_lat             double precision default null,
  p_lng             double precision default null,
  p_precision_m     integer default null,
  p_referencia      text default null,
  p_localidad_texto text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_folio  text;
  v_id     uuid;
  v_ruta   text;
  v_orden  smallint := 0;
  v_ip     text;
  v_huella text;
  v_texto  text := nullif(btrim(p_localidad_texto), '');
begin
  -- Reintento del mismo envío: regresa el folio que ya existe (no cuenta para el límite).
  select r.folio into v_folio from public.reportes r where r.clave_envio = p_clave_envio;
  if found then
    return v_folio;
  end if;

  -- Límite de envíos por conexión
  v_ip := btrim(split_part(coalesce(current_setting('request.headers', true)::json ->> 'x-forwarded-for', ''), ',', 1));
  if v_ip <> '' then
    v_huella := encode(extensions.digest(v_ip || ':reportatec', 'sha256'), 'hex');
    if (select count(*) from public.limite_envios l
        where l.huella = v_huella and l.creado_en > now() - interval '1 hour') >= 5
       or (select count(*) from public.limite_envios l
        where l.huella = v_huella and l.creado_en > now() - interval '1 day') >= 15 then
      raise exception 'Se enviaron muchos reportes desde esta conexión. Espera un rato e inténtalo de nuevo.'
        using errcode = '22023';
    end if;
  end if;

  if coalesce(array_length(p_fotos, 1), 0) not between 1 and 3 then
    raise exception 'El reporte necesita entre 1 y 3 fotos.' using errcode = '22023';
  end if;
  if (p_lat is null) <> (p_lng is null) then
    raise exception 'La ubicación GPS está incompleta.' using errcode = '22023';
  end if;
  if p_lat is not null and not (p_lat between 25.0 and 26.5 and p_lng between -104.0 and -102.0) then
    raise exception 'La ubicación está fuera del municipio.' using errcode = '22023';
  end if;
  if p_localidad_id is not null
     and not exists (select 1 from public.localidades l where l.id = p_localidad_id and l.activa) then
    raise exception 'La colonia o ejido no está en la lista.' using errcode = '22023';
  end if;
  if v_texto is not null and char_length(v_texto) not between 3 and 120 then
    raise exception 'Escribe el nombre completo de tu colonia o ejido.' using errcode = '22023';
  end if;
  if p_lat is null and p_localidad_id is null and v_texto is null then
    raise exception 'Indica dónde está el problema.' using errcode = '22023';
  end if;
  if not exists (select 1 from public.categorias c where c.id = p_categoria_id and c.activa) then
    raise exception 'La categoría no existe.' using errcode = '22023';
  end if;

  foreach v_ruta in array p_fotos loop
    v_orden := v_orden + 1;
    if v_ruta <> p_clave_envio::text || '/' || v_orden || '.jpg'
       or not exists (select 1 from storage.objects o where o.bucket_id = 'fotos-reportes' and o.name = v_ruta) then
      raise exception 'La foto % no se subió correctamente.', v_orden using errcode = '22023';
    end if;
  end loop;

  insert into public.reportes
    (clave_envio, categoria_id, descripcion, localidad_id, localidad_texto, ubicacion, precision_m, referencia)
  values (
    p_clave_envio,
    p_categoria_id,
    btrim(p_descripcion),
    p_localidad_id,
    case when p_localidad_id is null then v_texto end,
    case when p_lat is not null
      then extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography end,
    p_precision_m,
    nullif(btrim(p_referencia), '')
  )
  returning id, folio into v_id, v_folio;

  insert into public.fotos_reporte (reporte_id, ruta, orden)
  select v_id, ruta, ordinality::smallint
  from unnest(p_fotos) with ordinality as t(ruta, ordinality);

  if v_huella is not null then
    insert into public.limite_envios (huella) values (v_huella);
    delete from public.limite_envios l where l.creado_en < now() - interval '1 day';
  end if;

  return v_folio;
end;
$$;

revoke all on function public.crear_reporte from public;
grant execute on function public.crear_reporte to anon, authenticated;

-- ---------- Panel y consulta por folio ----------
-- Misma vista que en 0004 con la colonia escrita al final.
create or replace view public.reportes_panel
with (security_invoker = true)
as
select
  r.id,
  r.folio,
  r.estado,
  r.descripcion,
  r.referencia,
  r.precision_m,
  r.creado_en,
  r.actualizado_en,
  r.dependencia_id,
  c.nombre as categoria,
  c.clave  as categoria_clave,
  l.nombre as localidad,
  z.nombre as zona,
  extensions.st_y(r.ubicacion::extensions.geometry) as lat,
  extensions.st_x(r.ubicacion::extensions.geometry) as lng,
  coalesce(
    (select array_agg(f.ruta order by f.orden) from public.fotos_reporte f where f.reporte_id = r.id),
    '{}'
  ) as fotos,
  r.localidad_texto
from public.reportes r
join public.categorias c on c.id = r.categoria_id
left join public.localidades l on l.id = r.localidad_id
left join public.zonas z on z.id = l.zona_id;

revoke all on public.reportes_panel from public, anon;
grant select on public.reportes_panel to authenticated;

create or replace function public.consultar_folio(p_folio text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'folio',          r.folio,
    'estado',         r.estado,
    'categoria',      c.nombre,
    'dependencia',    d.nombre,
    'localidad',      coalesce(l.nombre, r.localidad_texto),
    'creado_en',      r.creado_en,
    'actualizado_en', r.actualizado_en,
    'historial', coalesce((
      select jsonb_agg(
               jsonb_build_object('estado', h.estado_nuevo, 'fecha', h.creado_en, 'nota', h.nota)
               order by h.creado_en, h.id)
      from public.historial_estados h
      where h.reporte_id = r.id
    ), '[]'::jsonb)
  )
  from public.reportes r
  join public.categorias c on c.id = r.categoria_id
  left join public.dependencias d on d.id = r.dependencia_id
  left join public.localidades l on l.id = r.localidad_id
  where r.folio = upper(btrim(p_folio))
$$;

revoke all on function public.consultar_folio from public;
grant execute on function public.consultar_folio to anon, authenticated;
