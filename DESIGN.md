# ClothCode: design

A small language for repeating cloth patterns. Plain browser JavaScript, no build step, no packages, works from a file and offline. Each file works as a classic script (adds to `window.ClothCode`) and with `require` in Node.

## A program
```
cloth 8 by 6
ground indigo
name sun = #f2b134

block star
  diamond sun 90
  repeat 3 times
    circle cream 60 - step * 15
  end
end

block band
  stripe brick 30 across
end

place star where (row + column) is even
place band turned column where (row + column) is odd
# a comment
```

## Grammar
One statement per line. Words are not case sensitive. `#` starts a comment, except `#` followed by exactly 3 or 6 hex digits and then a non-letter/digit, which is a colour.
```
program   = cloth { ground | name | block | place | tile | seam }
cloth     = "cloth" INT "by" INT              columns by rows, 1..40 each, must be the first statement
ground    = "ground" colour                    default cream, last one wins
tile      = "tile" NUMBER ["cm"]              finished side of one tile, 5..100, default 15
seam      = "seam" NUMBER ["cm"]              extra cloth on every edge, 0..3, default 1
name      = "name" WORD "=" colour
block     = "block" WORD NL { shape | repeat } "end"
repeat    = "repeat" expr "times" NL { shape | repeat } "end"     0..50; step counts 0,1,2...; inner step hides outer
shape     = "fill" colour
          | ("diamond" | "circle" | "square") colour [expr]
          | "triangle" colour [expr] ["up"|"right"|"down"|"left"]
          | "stripe" colour [expr] ["across"|"down"]
          | "use" WORD [expr]                  draws another block, scaled about the centre
place     = "place" WORD ["turned" expr] ("everywhere" | "where" cond)
cond      = and { "or" and } ; and = not { "and" not } ; not = "not" not | compare
compare   = expr "is" (["not"] ("even" | "odd") | ["not"] expr | "more" "than" expr | "less" "than" expr)
            a condition may also be wrapped in parentheses
expr      = term { ("+"|"-") term } ; term = unary { ("*"|"/"|"mod") unary } ; unary = ["-"] atom
atom      = NUMBER | "row" | "column" | "rows" | "columns" | "step" | "(" expr ")"
colour    = a built-in colour, a named colour, or #rgb / #rrggbb
```
- row and column start at 1 at the top left. They are only allowed in `place`. `step` only inside `repeat`. rows/columns anywhere.
- `mod` is never negative. Dividing or mod by 0 is an error.
- even/odd on a number that is not whole: false.
- Size is a percent of the tile, default 100, limited to 0..100. Size 0 draws nothing.
- `turned n` means n quarter turns clockwise, rounded, any whole number.
- Later `place` lines draw on top. Blocks may be used before they are written. A block that uses itself, directly or round a loop, is an error.
- Built-in colours: black #1b1714, white #ffffff, cream #f6ead2, gold #e0a526, brick #b5442a, red #c8202f, orange #e8742c, green #2f7d4f, teal #1f7a80, indigo #27346b, blue #2b62b8, purple #6b3480, pink #e2728f, brown #6e4327, grey #8d8a86.

## Shapes in a 100 x 100 tile (s = size, h = s/2, centre 50,50)
fill: whole tile. square: side s. circle: diameter s. diamond: points at h from the centre. triangle up: (50,50-h) (50+h,50+h) (50-h,50+h), other directions turn it. stripe across: full width, s high, centred; down: full height, s wide.

## API (the contract between files)
- `lang/lexer.js`: `lex(text) -> {tokens, errors}`; token `{type, value, line, col}`, line and col start at 1
- `lang/parser.js`: `parse(text) -> {ast, errors}`
- `lang/run.js`: `run(ast) -> {scene, errors}`; scene `{columns, rows, ground, blocks: {name: [shape]}, tiles: [{column,row,block,turn}]}` with turn 0..3 and tiles in drawing order; flat shapes `{kind:'rect',x,y,w,h,colour} | {kind:'circle',cx,cy,r,colour} | {kind:'poly',points:[[x,y]...],colour}`; colours lower-case #rrggbb. `use` is flattened.
- `lang/svg.js`: `svg(scene, {tile=100}) -> string`, one `<symbol>` per block and `<use>` per tile, no outside links
- `lang/index.js`: `compile(text) -> {ok, scene, svg, errors}`. Never throws. On error ok is false, scene and svg are null.
- `lang/cut.js`: `cut(scene) -> {width, height, ground, colours, pieces}`, the cutting list, in cm. The cloth is made by sewing each shape on top of the ground (applique), in drawing order.
  - Every piece is listed with its seam. Shapes that a later full-tile `fill` hides are left out.
  - `colours`: `[{colour, word, pieces:[{shape, w, h, count}], count, length}]`; `length` is how much cloth to buy from a roll 110 cm wide. Pieces are laid in rows by their outer rectangle, so the real need can be lower. It does not allow for shrinking or for matching a printed pattern.
- error: `{line, col, message, hint}`. Simple English, says what to do. Close misspellings give `Did you mean "diamond"?` in hint (edit distance up to 2). Report up to 10 errors, one per line at most.
- Limits: 20,000 characters, 2,000 shapes per flattened block, 200 blocks, use depth 20, 20,000 placed tiles, brackets 50 deep, repeats 20 deep. Going over is an error, never a hang. Check limits before doing the work.
- User words reach SVG only as escaped ids; never insert raw text.

## App (`index.html`, `app/app.js`, `app/app.css`, `app/lessons.js`)
Editor and cloth side by side, cloth above editor on a phone. Redraws 150 ms after typing stops. On error the last good cloth stays, and the message is shown with a button that jumps to the line. 11 lessons, each with a goal and a starting program, one new word at a time. The first screen shows a cloth already made and one clear thing to change. Share link keeps the program in the URL hash; download SVG and PNG. Saves the draft locally. Keyboard and screen reader usable, text contrast 4.5 to 1.
Look: a tailor's work table: the cloth is the hero and everything else stays quiet. No cream-and-serif template look, no card grid, no all-caps labels.

## Honest wording
Patterns here are our own. Do not name one after a real cloth tradition or give it a meaning unless a source is cited.
