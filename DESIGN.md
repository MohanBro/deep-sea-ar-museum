# Design plan

## The idea

A natural history museum at night. The rooms are dark, the specimens are lit, and the labels are short. The animals do the talking, so the interface stays out of their way.

The one thing to remember is **the descent**: on the home page you travel down through the water, and a depth gauge counts the metres until you reach the deepest animal.

## Colours

| Name | Value | Used for |
| --- | --- | --- |
| Abyss | `#060b0e` | Page background |
| Hall | `#0e171c` | Raised areas, such as the menu and panels |
| Rule | `#2a383f` | Thin lines |
| Paper | `#efe7d6` | Main text. Warm, like the paper of the old plates |
| Ash | `#a9b1ae` | Secondary text |
| Signal red | `#ff6b4f` | The only accent: main actions and the depth gauge |

Why red? Red light is the first colour to disappear as you go down, so many deep-sea animals are red: in the dark, they look black. ([NOAA](https://oceanexplorer.noaa.gov/ocean-fact/red-color/))

Water appears only as light: a dim blue-green glow from above that fades as you go deeper.

## Type

- **Ibarra Real Nova** for names and headings. It is based on 18th-century Spanish book type, so it belongs with the engraved plates in the collection. Its italic is used for scientific names.
- **Libre Franklin** for labels, facts and buttons. It follows Franklin Gothic, a long-serving choice for signs and labels.

Sizes jump rather than creep: very large names, then ordinary reading text, with little in between.

## Layout

- **Home:** one enormous animal running off the edge of the screen, the title low on the left. Below it, the descent: each animal has its own composition, never a row of matching boxes.
- **Exhibits:** the depth guide first (a real chart, drawn to scale), then an index set like a museum catalogue: name, size, depth, picture.
- **Creature page:** the 3D animal fills the top of the screen. Then the label text, its size next to a person, where it lives, an old plate from the archive, and the sources.
- **AR and 3D explorer:** full screen. Controls sit at the edges and only when needed.
- **Cards:** each card looks like a plate from a book: picture, name, scientific name.

## Rules

- One accent colour. No gradients on text or buttons, no glass effects, no glow boxes.
- No icons where a word works.
- Every number on the site has a source.
- Text stays at least 4.5 to 1 in contrast. Everything works with a keyboard.
- With "reduce motion" turned on, things fade or stay still instead of moving.
