# Fuentes de los datos científicos

> **Estado: pendiente de verificación por el autor.** Las URLs se listan para revisión
> manual; no se pudieron abrir desde el entorno donde se hicieron los cambios.

| # | Dato en el sitio | Valor | Dónde aparece | Fuente sugerida |
|---|---|---|---|---|
| 1 | El ADN es una doble hélice de dos hebras antiparalelas | — | `main.js` (punto «Extremo 3′ OH») | NHGRI, *Double Helix*: https://www.genome.gov/genetics-glossary/Double-Helix |
| 2 | La hélice del ADN-B es **derecha** | dextrógira | `main.js` (`helixPoint`), `index.html` (nota del modelo) | Berg et al., *Biochemistry* 5.ª ed., NCBI Bookshelf: https://www.ncbi.nlm.nih.gov/books/NBK22594/ |
| 3 | Cuatro bases: A, T, C, G; pares A–T y C–G | 4 bases | `main.js` (punto «Bases Nitrogenadas») | NHGRI, *Base Pair*: https://www.genome.gov/genetics-glossary/Base-Pair · NHGRI, *DNA Fact Sheet*: https://www.genome.gov/about-genomics/fact-sheets/Deoxyribonucleic-Acid-Fact-Sheet |
| 4 | Puentes de hidrógeno: A–T = 2, C–G = 3 | 2 / 3 | `main.js` (punto «Bases Nitrogenadas») | Berg, NBK22594 (arriba) |
| 5 | Distancia entre pares de bases (ADN-B) | ~0.34 nm (3.4 Å) | `main.js` (punto «Bases Nitrogenadas») | Berg, NBK22594 · Alberts, *MBoC* 4.ª ed.: https://www.ncbi.nlm.nih.gov/books/NBK26821/ |
| 6 | Pares de bases por vuelta (ADN-B) | ~10.5 | `main.js` (`BP_PER_TURN`, punto «Bases»), `index.html` | Berg, NBK22594 |
| 7 | Proporción paso/diámetro usada en el modelo | paso 3.4 nm, diámetro ~2 nm | `main.js` (`TWISTS`, comentario) | Berg, NBK22594 |
| 8 | Surco mayor: más ancho; ahí muchas proteínas reconocen la secuencia | ~2.2 nm entre fosfatos* | `main.js` (punto «Surco Mayor») | Alberts, NBK26821 · Lodish, *MCB* 4.ª ed.: https://www.ncbi.nlm.nih.gov/books/NBK21514/ |
| 9 | Surco menor: más estrecho; netropsina y distamicina se unen ahí (regiones A–T) | ~1.2 nm entre fosfatos* | `main.js` (punto «Surco Menor») | Berg, NBK22594 · Lodish, NBK21514 |
| 10 | Esqueleto azúcar-fosfato: exterior, enlaces fosfodiéster, carga negativa | — | `main.js` (punto «Esqueleto Azúcar-Fosfato») | NHGRI, *Phosphate Backbone*: https://www.genome.gov/genetics-glossary/Phosphate-Backbone · Lodish, NBK21514 |
| 11 | La polimerasa añade nucleótidos al 3′-OH: síntesis 5′→3′ | — | `main.js` (punto «Extremo 3′ OH») | Lodish, NBK21514 · Alberts, NBK26821 |

\* El ancho de los surcos depende de cómo se mida (distancia entre fosfatos o descontando
el radio de van der Waals). Revisar que el valor coincida con la definición de la fuente elegida.

## Datos que el sitio **no** menciona (referencia por si se agregan)

| Dato | Valor aproximado | Fuente sugerida |
|---|---|---|
| Pares de bases del genoma humano (haploide) | ~3 mil millones (3.1 × 10⁹) | NHGRI, *Human Genome Project Fact Sheet*: https://www.genome.gov/about-genomics/educational-resources/fact-sheets/human-genome-project |
| Genes codificantes de proteínas en humanos | ~20 000 | Misma página de NHGRI |
