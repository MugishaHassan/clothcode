# ClothCode

Type a few plain words and get two things: a picture of a cloth, and the list of pieces to cut so you can sew it.

```
cloth 5 by 4
ground cream
tile 20 cm
seam 1 cm

block gem
  diamond indigo 90
  square gold 30
end

place gem everywhere
```

This makes a cloth of 100 by 80 cm. It needs 20 indigo diamonds, 20 gold squares and one cream ground piece. ClothCode works out every size with its seam, and how much cloth to buy from a roll 110 cm wide.

**[Try it in your browser](https://mugishahassan.github.io/clothcode/)** or watch the [one-minute film](film/clothcode-demo.mp4).

## Why a language?

A repeating cloth is already a program: a few small drawings, and rules for where they go. Drawing it by hand means drawing the same thing many times. Changing one colour or size means counting the pieces again. Here you change one word, and the picture and the list both follow.

It is also a first programming language. Conditions, loops, names and reuse all show up as something you can see.

## Run it

Open `index.html` in a browser. There is nothing to install. It works without internet, and your work stays on your device.

Run the tests with Node 20 or newer: `node --test tests/*.test.js`

## The language

| Write | It means |
|---|---|
| `cloth 8 by 6` | 8 columns, 6 rows. Always the first line. |
| `ground indigo` | The colour behind everything. |
| `tile 15 cm` and `seam 1 cm` | Real sizes, used by the cutting list. |
| `name sun = #f2b134` | Your own word for a colour. |
| `block star` ... `end` | A small drawing that you can place many times. |
| `diamond`, `circle`, `square`, `triangle`, `stripe`, `fill` | Shapes: a colour, then a size in percent of the tile. |
| `use star 50` | Draws another block inside this one, at half size. |
| `repeat 3 times` ... `end` | Does it again. `step` counts 0, 1, 2. |
| `place star everywhere` | Puts the block on every tile. |
| `place star where (row + column) is even` | Puts it only where the rule is true. |
| `place star turned column everywhere` | Turns it by quarter turns. |

Rules can use `and`, `or`, `not`, `is`, `is more than`, `is less than`, `is even`, `is odd`, and sums with `+ - * / mod`. The full grammar is in [DESIGN.md](DESIGN.md). There are 11 lessons on the page and 12 programs in `samples/`.

## How it works

| File | Job |
|---|---|
| `lang/lexer.js` | Splits the text into words, numbers and colours. |
| `lang/parser.js` | A hand-written recursive-descent parser. It keeps going after a mistake, so it can report several at once. |
| `lang/run.js` | Checks names, finds blocks that use themselves, runs the rules and builds the scene. |
| `lang/svg.js` | Turns the scene into a picture. |
| `lang/cut.js` | Turns the same scene into the cutting list. |

Messages are written for beginners. `cloth 2x2` gives: *"cloth" needs the word "by" between the two numbers.*

Limits stop a program that would run for too long. For example, one block can hold 2,000 shapes at most.

## What it can't do

- The list is for applique: each shape is cut whole and sewn on top of the ground. It does not plan pieced quilts, where patches are joined edge to edge.
- The buy length places pieces in simple rows by their outer size. Careful placing can use less cloth.
- It does not allow for shrinking, or for matching a printed pattern.
- Shapes come from a small set. There are no free curves.

## Related work

Quilt design programs already work out cutting lists, and there is a [quilt language used in a university course](http://ozark.hendrix.edu/~yorgey/360/modules/12-Quilt-EDSL.html). ClothCode is a separate language in plain words, for beginners, that gives the picture and the list from one short program.

The patterns in the examples are made up for this project. The voice in the film is [Kokoro](https://github.com/thewh1teagle/kokoro-onnx) (Apache-2.0).

## Licence

MIT
