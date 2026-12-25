# Bía — Evidencia científica de anatomía y volumen

Documento vivo de respaldo científico para las fichas anatómicas de los **90 ejercicios** del catálogo (`js/services/anatomy-catalog.js`), el mapa SVG (`js/utils/anatomy-svg.js`) y el cálculo de volumen efectivo semanal (`js/services/weekly-volume.js`).

> Última auditoría completa: 25 de diciembre de 2026 (`v256`).
> Cuando se modifique una ficha anatómica, se añada un ejercicio al catálogo o salga nueva evidencia que cambie una decisión aquí recogida, actualiza este archivo en el mismo commit.

---

## 1. Principios transversales

1. **Nomenclatura (*Terminologia Anatomica*):** todo texto visible para el atleta o generado por Bía usa nombres anatómicos reales (`pectoral mayor`, `dorsal ancho`, `tríceps braquial`, `bíceps braquial`, `deltoides (porción lateral)`…). Nunca jerga de gimnasio («pecho alto», «espalda media», «aislamiento»).
2. **Énfasis, nunca aislamiento:** solo se marca `enfasis` cuando existe respaldo empírico (hipertrofia medida por RM/ecografía o EMG consistente) o dirección clara de fibras; si es una deducción dudosa, va `enfasis: null`.
3. **Regla de estabilizadores en volumen semanal (`js/services/weekly-volume.js`):**
   - Los sinergistas dinámicos reales en `secundarios` (ej. `tríceps braquial` en empujes, `bíceps braquial` en tirones) aportan `+0,5` series indirectas a su grupo muscular.
   - Los músculos que actúan principalmente como **estabilizadores isométricos** se documentan en `secundarios` con la etiqueta `(estabilizador …)` para mostrarse e iluminarse en el mapa anatómico **sin inflar** el volumen semanal indirecto de otro grupo (`groupForAnatomicalMuscle()` excluye cualquier etiqueta con `estabilizador`, además de `pectoral menor`, `serrato anterior`, `trapecio (porción superior)` y antebrazo/tibial).
   - Casos activos con esta regla: `bíceps braquial (estabilizador del codo)` en aperturas/cruces libres; `recto abdominal (estabilizador del tronco)` en las 5 flexiones y `Sentadilla copa`; `oblicuos (estabilizador del tronco)` en `Jalón unilateral en polea`; `tríceps braquial (cabeza larga, estabilizador del codo)` en `Pullover en polea`; `dorsal ancho (estabilizador del hombro)` en `Rueda abdominal`; `pectoral menor (estabilizador escapular)` en `Fondos`.
4. **Nivel de evidencia:**
   - **Alto (RM / ecografía):** crecimiento muscular longitudinal medido por resonancia magnética o ecografía.
   - **Moderado (EMG):** activación electromiográfica aguda o brazos de momento anatómicos.
   - **Biomecánico / extrapolado:** mecánica articular o extrapolación desde máquinas equivalentes (revisar primero si se publican ensayos directos).

---

## 2. Evidencia por bloque muscular

### Pecho (16 ejercicios + `Flexiones diamante`)

| Ejercicios | Decisión en catálogo | Evidencia principal | Nivel |
| --- | --- | --- | --- |
| `Press banca`, `Press plano con mancuernas` | `pectoral mayor` (énfasis `porción esternocostal`) · sec. `tríceps braquial`, `deltoides (porción anterior)`. | Lauver, Cayot & Scheuermann (2016, *Eur. J. Sport Sci.*); Rodríguez-Ridao et al. (2020, *IJERPH*); Welsch, Bird & Mayhew (2005, *JSCR* 19(2):449–452); Farias et al. (2017, PubMed). | Moderado–Alto |
| `Press inclinado con barra`, `Press inclinado con mancuernas` | Énfasis `porción clavicular` (ángulo óptimo ~30°; ≥45° desplaza carga excesiva al deltoides anterior). | Lauver et al. (2016); Chaves et al. (2020, *Int. J. Exerc. Sci.*); Rodríguez-Ridao et al. (2020, *IJERPH*). | Alto (ecografía) / Moderado (EMG) |
| `Press declinado con barra`, `Press declinado con mancuernas` | Énfasis `porción abdominal`; menor participación relativa del deltoides anterior. | Glass & Armstrong (1997, *JSCR*, −15° vs. +30°); Barnett et al. (1995, *JSCR*); Lauver et al. (2016). | Moderado (EMG) |
| `Aperturas planas con mancuernas`, `Aperturas inclinadas con mancuernas` | Sin `tríceps braquial`; incluyen `bíceps braquial (estabilizador del codo)`. Plano → `porción esternocostal`; inclinado (~30°) → `porción clavicular`. | Solstad et al. (2020, *J. Sports Sci. Med.*: +76 % RMS en bíceps braquial, $p < 0.001$, $ES = 3.07$); Welsch et al. (2005: menor tiempo de activación por caída de torque arriba); Reiser et al. (2017, *JEPonline*: mayor esternocostal en plano vs. inclinado); Rodríguez-Ridao et al. (2020). | Moderado (EMG) |
| `Aperturas en máquina` | `pectoral mayor` (énfasis `porción esternocostal`) · sec. `deltoides (porción anterior)` (sin `tríceps braquial`, sin `bíceps braquial`). | Rocha Júnior, Gentil, Oliveira & Carmo (2007, *Rev. Bras. Med. Esporte*, 10RM: pectoral mayor y deltoides anterior equivalentes a press banca; tríceps significativamente menor); Ackland et al. (2008, *J. Anat.*); Pinto et al. (2025, *JSCR* 39(5):523–530, PMID 40266636: ~21 % crecimiento esternocostal y ~17–18 % clavicular en 12 sem). | Alto (ecografía) / Moderado (EMG) |
| `Cruce de poleas` | `pectoral mayor` (énfasis `porción esternocostal` a altura media) · sec. `deltoides (porción anterior)`, `bíceps braquial (estabilizador del codo)`. Nota explica variación por altura de poleas. | Mecánica de aducción horizontal con cable + estabilización isométrica del codo (coherente con Solstad 2020 y Ackland 2008). | Moderado / Biomecánico |
| `Press Hammer`, `Press en poleas` | `pectoral mayor` (énfasis `porción esternocostal`) · sec. `tríceps braquial`, `deltoides (porción anterior)`. | Mecánica de empuje horizontal convergente / guiado (coherente con Farias 2017 y Rocha Júnior 2007). | Biomecánico |
| `Flexiones`, `inclinadas`, `declinadas`, `abiertas`, `diamante` | Todas marcan `recto abdominal (estabilizador del tronco)` (sin inflar Core). `Flexiones abiertas` no promete más activación de pectoral que manos juntas/medias. | Cogley et al. (2005, *JSCR* 19(3):628–633, n = 40: manos estrechas superaron a manos anchas en tríceps braquial y pectoral mayor, $p < 0.05$); literatura EMG de plancha/flexiones estables sobre el suelo. | Moderado (EMG) |

### Espalda (17 ejercicios)

| Ejercicios | Decisión en catálogo | Evidencia principal | Nivel |
| --- | --- | --- | --- |
| `Dominadas`, `Dominadas supinas` | Ambas `dorsal ancho` principal; supinas co-principal `bíceps braquial`; pronas mayor reclutamiento de `trapecio (porción inferior)`. | Youdas et al. (2010, *JSCR*, Mayo Clinic: dorsal ancho 117–130 % MVIC; supinas mayor bíceps braquial; pronas mayor trapecio inferior). | Moderado (EMG) |
| `Jalón al pecho` (medio, abierto, cerrado, neutro, supino, máquina) | `dorsal ancho` principal en todos. `Agarre abierto` no promete más activación de dorsal que agarre medio (evita ancho extremo que recorta fuerza y recorrido). | Andersen et al. (2014, *JSCR*, 6RM: sin diferencia en activación total de dorsal ancho ni trapecio entre 1×, 1,5× y 2×; menor carga en 2×); Lusk, Hale & Russell (2010, *JSCR* 24(7):1895–1900: prono > supino en dorsal ancho, $p < 0.05$). | Moderado (EMG) |
| `Jalón unilateral en polea` | Incluye `oblicuos (estabilizador del tronco)` sin inflar Core. | Fenwick, Brown & McGill (2009, *JSCR* 23(5):1408–1417: tirones a un brazo exigen estabilización anti-rotación del tronco). | Moderado (EMG) |
| `Dominadas australianas`, `Remo con barra`, `Remo en polea baja`, `Remo en máquina`, `Remo T` | Todos comparten `principales: ['dorsal ancho', 'trapecio (porción media)']`. `Remo con barra` incluye `erector de la columna`; `Remo en máquina` y `australianas` descargan zona lumbar. | Fenwick, Brown & McGill (2009, *JSCR* 23(5):1408–1417: remo con barra máxima carga lumbar y erector; remo invertido alta activación dorsal con mínima carga lumbar). | Moderado (EMG) |
| `Remo unilateral con mancuerna` | `dorsal ancho` principal · sec. `redondo mayor`, `deltoides (porción posterior)`, `trapecio (porción media)`, `bíceps braquial`. | Mecánica de extensión de hombro con apoyo contralateral estable. | Biomecánico |
| `Pullover en polea` | `dorsal ancho` principal · sec. `redondo mayor`, `tríceps braquial (cabeza larga, estabilizador del codo)`. **Sin** `pectoral mayor` (no infla Pecho ni Tríceps). | Muyor, López-Miñarro & Alacid (2022, *Applied Sciences*, n = 20): pullover en polea supera significativamente al pullover en banco en dorsal ancho y tríceps braquial, mientras el pectoral mayor es significativamente menor que en banco con barra. | Moderado (EMG) |
| `Encogimientos de hombros` | `trapecio (porción superior)` · sec. `flexores del antebrazo`. | Anatomía funcional de elevación escapular; agarre isométrico sin inflar volumen. | Biomecánico |

### Piernas (22 ejercicios)

| Ejercicios | Decisión en catálogo | Evidencia principal | Nivel |
| --- | --- | --- | --- |
| `Sentadilla con barra`, `Sentadilla sin peso`, `Sentadilla con mancuernas` | `cuádriceps` y `glúteo mayor` · sec. `aductores` (sin `isquiotibiales`; `erector de la columna` solo con carga externa; `flexores del antebrazo` en mancuernas). | Kubo, Ikebukuro & Yata (2019, *Eur. J. Appl. Physiol.*, 10 sem RM: +4,9 % cuádriceps [vastos], +6,7 % glúteo mayor, +6,2 % aductores en sentadilla profunda; isquiotibiales y recto femoral sin cambio significativo); Clark, Lambert & Hunter (2019, *JSCR*). | Alto (RM) / Moderado (EMG) |
| `Sentadilla copa` | `cuádriceps` y `glúteo mayor` · sec. `aductores`, `erector de la columna`, `recto abdominal (estabilizador del tronco)` (sin inflar Core). | Gullett et al. (2009, *JSCR*: carga frontal logra activación comparable de cuádriceps con menor compresión de rodilla y menor momento lumbar); literatura EMG de estabilización anterior del tronco. | Moderado (EMG / cinética) |
| `Sentadilla búlgara` | `cuádriceps` y `glúteo mayor` · sec. `aductores`, `isquiotibiales`; nota incluye `glúteo medio` (sin zona SVG propia) y efecto del ángulo del torso. | McCurdy et al. (2010, *J. Sport Rehabil.* 19(1):57–70, PMID 20231745: significativamente mayor EMG de `glúteo medio` e `isquiotibiales`, $p < 0.01$, frente a sentadilla bilateral al 85 % 3RM). | Moderado (EMG) |
| `Sentadilla Hack`, `Sentadilla péndulo` | `principales: ['cuádriceps']` · sec. `glúteo mayor`, `aductores` (sin `erector de la columna` por el respaldo fijo). | Clark, Lambert & Hunter (2019, *JSCR*: erector de la columna significativamente menor en Hack que en barra libre). **Pendiente revisar si salen estudios EMG/RM directos en máquina péndulo moderna** (actualmente extrapolado por cinemática de respaldo fijo y flexión profunda de rodilla). | Moderado (Hack) / Biomecánico extrapolado (Péndulo) |
| `Prensa de piernas`, `Prensa de piernas vertical` | `cuádriceps`, `glúteo mayor` · sec. `aductores`. | Da Silva et al. (2008, *JSCR* 22(4):1059–1065: pies bajos incrementan activación de cuádriceps al 80 %). | Moderado (EMG) |
| `Peso muerto`, `Peso muerto rumano con barra`, `con mancuernas` | Convencional: `glúteo mayor`, `isquiotibiales` · sec. `cuádriceps`, `erector de la columna`, `trapecio`, `flexores del antebrazo`. Rumano: `isquiotibiales`, `glúteo mayor` · sec. `erector de la columna`, `flexores del antebrazo`. | Martín-Fuentes, Oliva-Lozano & Muyor (2020, *PLoS ONE*, PMID 32107499, revisión sistemática EMG: alta activación de erector, cuádriceps, glúteo mayor e isquiotibiales; rumano desplaza protagonismo relativo hacia isquiotibiales). | Moderado (revisión sistemática EMG) |
| `Hip Thrust`, `Hip Thrust en máquina`, `Puente de glúteo` | `glúteo mayor` principal; **sin `isquiotibiales`** en secundarios (`cuádriceps` en Hip Thrust; `[]` en puente). | Plotkin et al. (2023, *Front. Physiol.*, PMID 37461495, 9 sem RM: crecimiento de glúteo mayor similar a sentadilla; crecimiento nulo/insignificante de isquiotibiales y bajo en cuádriceps/aductores). | Alto (RM) |
| `Extensión de pierna` | `cuádriceps` (énfasis `recto femoral`). | Zabaleta-Korta et al. (2021, *J. Sports Sci.*, PMID 34743671, ECA con RM: crecimiento en las 3 regiones del recto femoral frente a sentadilla en Smith); Kubo et al. (2019). | Alto (ECA con RM) |
| `Curl femoral sentado`, `Curl femoral tumbado` | `isquiotibiales` · sec. `gastrocnemio`. Nota destaca la superioridad del curl sentado por mayor estiramiento desde la cadera. | Maeo et al. (2021, *Med. Sci. Sports Exerc.* 53(4):825–837, 12 sem RM: +14 % sentado vs. +9 % tumbado en volumen total de isquiotibiales). | Alto (RM) |
| `Elevación de talones de pie`, `Elevación de talones sentado` | De pie: `gastrocnemio` · sec. `sóleo` (mayor crecimiento total). Sentado: `sóleo` · **`secundarios: []`** (sin `gastrocnemio`). | Kinoshita, Maeo, Isaka et al. (2023, *Front. Physiol.*, PMID 38155923, 12 sem RM: de pie +9,2 %/+12,4 % gastrocnemio vs. sentado +0,6 %/+1,7 % no significativo; sóleo similar en ambas +2,1 % vs. +2,9 %). | Alto (RM) |
| `Zancadas`, `Aductores en máquina` | `Zancadas`: `cuádriceps`, `glúteo mayor` · sec. `aductores` (+ `glúteo medio` en nota). `Aductores en máquina`: `aductores`. | Anatomía funcional y mecánica unilateral/aducción de cadera. | Biomecánico |

### Hombros (12 ejercicios)

| Ejercicios | Decisión en catálogo | Evidencia principal | Nivel |
| --- | --- | --- | --- |
| `Press militar`, `Press de hombros con mancuernas`, `Press Arnold`, `Press de hombros en máquina` | `deltoides (porción anterior)` · sec. `deltoides (porción lateral)`, `tríceps braquial`, `trapecio (porción superior)` (excluido del volumen de Espalda). | Campos et al. (2020, *J. Hum. Kinet.*, PMC7706677: anterior 33,3 % MVIC, lateral 27,9 % MVIC, posterior 11,4 % MVIC); Saeterbakken & Fimland (2013, *JSCR*, 80 % 1RM: mancuernas mayor deltoides por estabilización; barra mayor carga y tríceps). | Moderado (EMG) |
| `Elevaciones laterales con mancuernas`, `Elevaciones laterales en polea` | `deltoides (porción lateral)` · sec. `supraespinoso`, `deltoides (porción anterior)`, `trapecio (porción superior)`. Diferencia de curva de resistencia sin afirmar superioridad hipertrófica de la polea. | Larsen et al. (2025, *Front. Physiol.*, n = 24, 8 sem ecografía: hipertrofia equivalente del deltoides lateral +3,3 % a +4,6 % entre polea y mancuerna). | Alto (ecografía) |
| `Elevaciones frontales con mancuernas` | `deltoides (porción anterior)` · sec. `pectoral mayor (porción clavicular)`. | Coratella et al. (2020, *IJERPH*, PubMed: activación muy alta tanto en deltoides anterior como en porción clavicular del pectoral mayor). | Moderado (EMG) |
| `Elevaciones posteriores con mancuernas`, `en polea`, `Aperturas posteriores en máquina`, `Jalón a la cara` | `deltoides (porción posterior)` · sec. `trapecio (porción media)`, `romboides`/`redondo menor`, `infraespinoso`. En máquina se recomienda agarre neutro (palmas enfrentadas). | Schoenfeld et al. (2013, *JSCR*, n = 19: agarre neutro superó significativamente al prono en deltoides posterior e infraespinoso). | Moderado (EMG) |
| `Flexiones en pica` | `deltoides (porción anterior)` · sec. `deltoides (porción lateral)`, `tríceps braquial`, `pectoral mayor (porción clavicular)`, `serrato anterior`. | Mecánica de empuje vertical corporal. | Biomecánico |

### Bíceps (8 ejercicios) y Tríceps (8 ejercicios)

| Ejercicios | Decisión en catálogo | Evidencia principal | Nivel |
| --- | --- | --- | --- |
| `Curl de bíceps con mancuernas`, `con barra`, `con barra Z`, `en polea`, `concentrado` | `bíceps braquial` · sec. `braquial`, `braquiorradial` (excluidos de inflar otros grupos). Barra Z destacada por ergonomía de muñecas, no por superioridad de carga. | Marcolin et al. (2018, *PeerJ*: diferencias mínimas entre barra Z y barra recta en bíceps braquial y braquiorradial). | Moderado (EMG) |
| `Curl martillo` | `braquiorradial`, `braquial` · sec. `bíceps braquial`. | Coratella et al. (2023, PubMed: agarre supino supera al neutro en bíceps braquial; en neutro braquiorradial y braquial cobran protagonismo manteniendo participación del bíceps). | Moderado (EMG) |
| `Curl en banco predicador`, `Curl inclinado con mancuernas` | `bíceps braquial` · sec. `braquial`, `braquiorradial`; notas reflejan la diferencia del ángulo de hombro y control del tramo inicial/estirado. | Oliveira et al. (2009, *J. Sports Sci. Med.*); Pedrosa et al. (2023, *Sports*, PubMed: entrenar el tramo inicial/estirado promueve mayores adaptaciones). | Alto (ecografía, Pedrosa 2023) / Moderado (EMG) |
| `Extensión sobre la cabeza en polea`, `Copa de tríceps`, `Press francés` | `tríceps braquial` (énfasis `cabeza larga`) por entrenamiento en estiramiento con el brazo elevado/atrasado. | Maeo et al. (2023, *Eur. J. Sport Sci.*, 12 sem RM: +28,5 % vs. +19,6 % en cabeza larga y +19,9 % vs. +13,9 % en tríceps total sobre la cabeza frente a brazo neutro); Kholinne et al. (2018, *Acta Orthop. Traumatol. Turc.*, PMID 29503079). | Alto (RM) |
| `Extensión de tríceps en polea`, `con cuerda` | `tríceps braquial` sin énfasis de cabeza (`enfasis: null`). | Maeo et al. (2023); Kholinne et al. (2018). | Alto (RM) |
| `Fondos`, `Fondos en banco` | `Fondos` (paralelas): `tríceps braquial` · sec. `pectoral mayor (porción abdominal)`, `deltoides (porción anterior)`, `pectoral menor (estabilizador escapular)`. `Fondos en banco`: **sin `pectoral mayor`** (solo `deltoides (porción anterior)`). | McKenzie et al. (2022, PubMed: paralelas superan ampliamente a fondos en banco en tríceps, pectoral mayor y deltoides anterior; en banco el torso vertical minimiza la participación pectoral). | Moderado (EMG) |

### Core (7 ejercicios)

| Ejercicios | Decisión en catálogo | Evidencia principal | Nivel |
| --- | --- | --- | --- |
| `Rueda abdominal` | `recto abdominal`, `transverso del abdomen` · sec. `oblicuos`, `dorsal ancho (estabilizador del hombro)` (sin inflar Espalda). | Escamilla et al. (2006, *Physical Therapy* 86(5):656–671: activación máxima en recto abdominal y oblicuos, más fuerte co-activación estabilizadora del dorsal ancho). | Moderado (EMG) |
| `Plancha lateral` | `oblicuos` · sec. `transverso del abdomen`, `recto abdominal`; nota incluye `glúteo medio` (sin zona SVG propia). | Ekstrom, Donatelli & Carp (2007, *JOSPT*: activación >45 % MVIC en oblicuos y glúteo medio). | Moderado (EMG) |
| `Elevación de piernas colgado` | `recto abdominal` · sec. `oblicuos`, `flexores del antebrazo`; nota advierte sobre los flexores de cadera (`recto femoral`). | Literatura EMG en elevación colgado (alta demanda anti-extensión/enrollamiento pélvico de recto abdominal y oblicuos junto a flexores de cadera). | Moderado (EMG) |
| `Plancha`, `Crunch en polea`, `Crunch abdominal`, `Abdominales en bicicleta` | Enfoque abdominal directo y estabilización del tronco según plano (isométrico, flexión con carga, flexión/rotación). | Escamilla et al. (2006); Ekstrom et al. (2007). | Moderado (EMG) |

---

## 3. Mitos descartados (no reintroducir)

- **«Flexiones abiertas trabajan más el pectoral que las estándar/estrechas»** → Desmentido por Cogley et al. (2005): manos más estrechas dieron mayor EMG tanto en tríceps como en pectoral mayor por mayor rango de movimiento.
- **«Jalón al pecho agarre muy abierto activa más el dorsal ancho»** → Desmentido por Andersen et al. (2014) y Lusk et al. (2010): no supera al agarre medio y reduce la carga movida.
- **«Elevación de talones sentado también entrena el gastrocnemio»** → Desmentido por RM en Kinoshita et al. (2023): crecimiento del gastrocnemio prácticamente nulo (+0,6 %/+1,7 %, no significativo).
- **«Hip Thrust y sentadilla con barra entrenan bien los isquiotibiales»** → Desmentido por RM en Kubo et al. (2019) y Plotkin et al. (2023): crecimiento nulo o insignificante de isquiotibiales en ambos.
- **«Pullover en polea de pie y fondos en banco cuentan como volumen de Pecho»** → Contradicho por Muyor et al. (2022) y McKenzie et al. (2022): participación pectoral baja frente a sus variantes en banco/paralelas.
- **«Estabilizadores isométricos suman +0,5 series de hipertrofia a otros grupos»** → Excluidos en `weekly-volume.js` vía etiqueta `(estabilizador …)` para evitar inflar Core, Bíceps, Tríceps o Espalda.

---

## 4. Zonas pendientes de mejoras futuras

- **`glúteo medio` en el mapa SVG:** hoy se menciona en notas (`Sentadilla búlgara`, `Zancadas`, `Plancha lateral`) respaldado por McCurdy (2010) y Ekstrom (2007), pero todavía no tiene su propia zona interactiva en `js/utils/anatomy-svg.js`.
- **`Sentadilla péndulo`:** revisar si se publican estudios EMG/RM específicos de máquinas pendulares modernas frente a Hack Squat.
