(function () {
'use strict';
var data = {
 "starter": "cloth 8 by 6\nground indigo\n\nblock star\n  diamond gold 90\n  circle indigo 44\n  diamond cream 24\nend\n\nblock bar\n  stripe brick 30 across\n  stripe cream 8 across\nend\n\nplace star where (row + column) is even\nplace bar where (row + column) is odd\n",
 "lessons": [
  {
   "id": "size",
   "title": "1. Size",
   "goal": "Make the gold diamond smaller by changing the number after it.",
   "text": "cloth 6 by 4\nground indigo\n\nblock star\n  diamond gold 90\n  circle indigo 30\nend\n\nplace star everywhere\n"
  },
  {
   "id": "ground",
   "title": "2. Ground",
   "goal": "Change the ground colour, which shows wherever nothing is drawn.",
   "text": "cloth 6 by 4\nground teal\n\nblock dot\n  circle cream 60\nend\n\nplace dot everywhere\n"
  },
  {
   "id": "block",
   "title": "3. Block",
   "goal": "A block is a small drawing with a name, so add a second circle before its end.",
   "text": "cloth 6 by 4\nground brick\n\nblock coin\n  circle gold 80\n  # add a smaller circle here\nend\n\nplace coin everywhere\n"
  },
  {
   "id": "shape",
   "title": "4. Shape",
   "goal": "Swap diamond for circle, square or triangle and see the new shape.",
   "text": "cloth 6 by 4\nground cream\n\nblock mark\n  diamond brick 90\n  diamond cream 50\n  diamond indigo 24\nend\n\nplace mark everywhere\n"
  },
  {
   "id": "place",
   "title": "5. Place",
   "goal": "Put your second block on the cloth with another place line at the end.",
   "text": "cloth 6 by 4\nground indigo\n\nblock sun\n  circle orange 70\nend\n\nblock gem\n  diamond cream 50\nend\n\nplace sun everywhere\n# delete the # below to use that line\n# place gem everywhere\n"
  },
  {
   "id": "where",
   "title": "6. Where",
   "goal": "Use where to choose the squares, then change 1 to another row number.",
   "text": "cloth 6 by 5\nground green\n\nblock sun\n  circle gold 75\nend\n\nblock gem\n  diamond cream 75\nend\n\nplace gem everywhere\nplace sun where row is 1\n"
  },
  {
   "id": "even",
   "title": "7. Even and odd",
   "goal": "Add row and column together to make a checkerboard, then try odd in place of even.",
   "text": "cloth 8 by 6\nground black\n\nblock tile\n  fill red\n  diamond cream 40\nend\n\nplace tile where (row + column) is even\n"
  },
  {
   "id": "turned",
   "title": "8. Turned",
   "goal": "Turn a block in quarter turns by changing the number after turned.",
   "text": "cloth 6 by 6\nground cream\n\nblock corner\n  triangle teal 100 left\n  triangle brick 50 up\nend\n\nplace corner turned 1 where row is odd\nplace corner turned column where row is even\n"
  },
  {
   "id": "repeat",
   "title": "9. Repeat and step",
   "goal": "Change how many times the circles repeat, where step counts 0, 1, 2 and so on.",
   "text": "cloth 5 by 4\nground indigo\n\nblock rings\n  repeat 3 times\n    circle cream 90 - step * 30\n    circle indigo 75 - step * 30\n  end\nend\n\nplace rings everywhere\n"
  },
  {
   "id": "use",
   "title": "10. Use",
   "goal": "Draw one block inside another with use, and change its size.",
   "text": "cloth 5 by 4\nground purple\n\nblock gem\n  diamond gold 100\n  diamond purple 50\nend\n\nblock frame\n  circle cream 96\n  use gem 80\nend\n\nplace frame everywhere\n"
  },
  {
   "id": "sew",
   "title": "11. Tile and seam",
   "goal": "Change the tile size, then open the cutting list under the cloth to see what to cut and buy.",
   "text": "cloth 5 by 4\nground cream\ntile 20 cm\nseam 1 cm\n\nblock gem\n  diamond indigo 90\n  square gold 30\nend\n\nplace gem everywhere\n"
  }
 ],
 "samples": [
  {
   "id": "lamp-rows",
   "title": "Lamp rows",
   "text": "cloth 8 by 6\nground indigo\n\nblock star\n  diamond gold 90\n  circle indigo 44\n  diamond cream 24\nend\n\nblock bar\n  stripe brick 30 across\n  stripe cream 8 across\nend\n\nplace star where (row + column) is even\nplace bar where (row + column) is odd\n"
  },
  {
   "id": "round-windows",
   "title": "Round windows",
   "text": "cloth 7 by 7\nground teal\n\nblock window\n  circle cream 96\n  circle teal 76\n  circle orange 56\n  circle cream 24\nend\n\nblock dot\n  circle gold 22\nend\n\nplace window where (row + column) is even\nplace dot where (row + column) is odd\n"
  },
  {
   "id": "pinwheels",
   "title": "Pinwheels",
   "text": "cloth 8 by 8\nground cream\nname sea = #1f5f7a\n\nblock blade\n  triangle sea 100 left\n  triangle orange 50 up\nend\n\nplace blade where row is odd and column is odd\nplace blade turned 1 where row is odd and column is even\nplace blade turned 2 where row is even and column is even\nplace blade turned 3 where row is even and column is odd\n"
  },
  {
   "id": "nested-squares",
   "title": "Nested squares",
   "text": "cloth 6 by 6\nground black\n\nblock steps\n  repeat 3 times\n    square red 92 - step * 30\n    square black 82 - step * 30\n  end\n  square gold 10\nend\n\nblock corner\n  diamond gold 60\n  diamond black 40\nend\n\nplace steps where (row + column) is even\nplace corner where (row + column) is odd\n"
  },
  {
   "id": "plain-check",
   "title": "Green check",
   "text": "cloth 12 by 10\nground white\nname leaf = #3d7a4e\n\nblock across\n  stripe leaf 50 across\nend\n\nblock down\n  stripe leaf 50 down\nend\n\nblock both\n  fill #1f4a30\nend\n\nplace across where row is odd\nplace down where column is odd\nplace both where row is odd and column is odd\n"
  },
  {
   "id": "night-diamonds",
   "title": "Night diamonds",
   "text": "cloth 9 by 7\nground #171c38\n\nblock gem\n  diamond purple 100\n  diamond pink 72\n  diamond gold 44\n  diamond white 16\nend\n\nblock spark\n  diamond cream 30\nend\n\nplace spark everywhere\nplace gem where (row + column) mod 4 is 0\nplace gem where (row - column) mod 4 is 0\n"
  },
  {
   "id": "rising-steps",
   "title": "Rising points",
   "text": "cloth 10 by 8\nground cream\n\nblock wedge\n  triangle indigo 100 up\n  triangle blue 60 up\n  triangle cream 24 up\nend\n\nblock line\n  stripe brick 16 across\nend\n\nplace line everywhere\nplace wedge where (row + column) mod 3 is 0\nplace wedge turned 2 where (row + column) mod 3 is 1\n"
  },
  {
   "id": "border-frame",
   "title": "Framed seeds",
   "text": "cloth 11 by 9\nground brick\n\nblock edge\n  fill brown\n  diamond gold 80\n  circle brown 28\nend\n\nblock seed\n  circle cream 28\n  circle brick 12\nend\n\nplace seed where (row + column) is even\nplace edge where row is 1 or row is rows\nplace edge where column is 1 or column is columns\n"
  },
  {
   "id": "ripple",
   "title": "Ripple",
   "text": "cloth 9 by 9\nground #0f3d44\nname foam = #d8efe6\n\nblock ring\n  repeat 4 times\n    circle foam 96 - step * 24\n    circle teal 84 - step * 24\n  end\nend\n\nblock drop\n  circle orange 40\n  circle foam 16\nend\n\nplace ring everywhere\nplace drop where (row - 5) * (row - 5) + (column - 5) * (column - 5) is less than 7\n"
  },
  {
   "id": "turning-flags",
   "title": "Turning flags",
   "text": "cloth 10 by 8\nground white\n\nblock flag\n  triangle red 100 right\n  square black 24\nend\n\nplace flag turned row + column where (row + column) is even\nplace flag turned row where (row + column) is odd\n"
  },
  {
   "id": "flower-beds",
   "title": "Flower beds",
   "text": "cloth 8 by 8\nground green\nname petal = #f4a6b8\n\nblock leaf\n  diamond #8fc27a 100\n  diamond green 64\nend\n\nblock flower\n  use leaf\n  circle petal 62\n  diamond white 46\n  circle gold 20\nend\n\nplace leaf everywhere\nplace flower where row mod 2 is 1 and column mod 2 is 1\nplace flower where row mod 2 is 0 and column mod 2 is 0\n"
  },
  {
   "id": "broad-stripes",
   "title": "Broad stripes",
   "text": "cloth 12 by 10\nground #f3ead7\n\nblock wide\n  stripe indigo 100 down\n  stripe gold 14 down\nend\n\nblock thin\n  stripe brick 24 down\nend\n\nblock band\n  stripe teal 60 across\n  stripe cream 10 across\nend\n\nblock knot\n  square cream 46\n  square brick 22\nend\n\nplace wide where column mod 6 is 1 or column mod 6 is 2\nplace thin where column mod 6 is 4 or column mod 6 is 0\nplace band where row mod 5 is 3\nplace knot where row mod 5 is 3 and (column mod 6 is 4 or column mod 6 is 0)\n"
  }
 ],
 "words": [
  [
   "cloth",
   "Sets the size: columns, then rows."
  ],
  [
   "by",
   "Goes between the two size numbers."
  ],
  [
   "ground",
   "The colour behind everything."
  ],
  [
   "tile",
   "Sets how big one square is when you sew it, in cm."
  ],
  [
   "seam",
   "Sets the extra cloth around every piece, in cm."
  ],
  [
   "name",
   "Gives your own name to a colour."
  ],
  [
   "block",
   "Starts a small drawing with a name."
  ],
  [
   "end",
   "Closes a block or a repeat."
  ],
  [
   "fill",
   "Colours the whole square."
  ],
  [
   "diamond",
   "Draws a diamond."
  ],
  [
   "circle",
   "Draws a circle."
  ],
  [
   "square",
   "Draws a square."
  ],
  [
   "triangle",
   "Draws a triangle."
  ],
  [
   "up",
   "Points a triangle up."
  ],
  [
   "right",
   "Points a triangle right."
  ],
  [
   "down",
   "Points a triangle down, or runs a stripe top to bottom."
  ],
  [
   "left",
   "Points a triangle left."
  ],
  [
   "stripe",
   "Draws a band."
  ],
  [
   "across",
   "Runs a stripe from side to side."
  ],
  [
   "use",
   "Draws another block inside this one."
  ],
  [
   "repeat",
   "Does the lines inside more than once."
  ],
  [
   "times",
   "Goes after the repeat number."
  ],
  [
   "step",
   "Which repeat you are on, starting at 0."
  ],
  [
   "place",
   "Puts a block on the cloth."
  ],
  [
   "everywhere",
   "On every square."
  ],
  [
   "where",
   "Only on squares that pass a test."
  ],
  [
   "turned",
   "Turns a block by quarter turns."
  ],
  [
   "row",
   "The row of a square, starting at 1 at the top."
  ],
  [
   "column",
   "The column of a square, starting at 1 at the left."
  ],
  [
   "rows",
   "How many rows the cloth has."
  ],
  [
   "columns",
   "How many columns the cloth has."
  ],
  [
   "is",
   "Starts a test."
  ],
  [
   "even",
   "A number like 2, 4 or 6."
  ],
  [
   "odd",
   "A number like 1, 3 or 5."
  ],
  [
   "not",
   "Turns a test around."
  ],
  [
   "and",
   "Both tests must pass."
  ],
  [
   "or",
   "Either test may pass."
  ],
  [
   "more",
   "Used in \"is more than\"."
  ],
  [
   "less",
   "Used in \"is less than\"."
  ],
  [
   "than",
   "Goes after more or less."
  ],
  [
   "mod",
   "What is left over after dividing."
  ],
  [
   "#",
   "A note for people. Also starts a colour such as #f2b134."
  ]
 ],
 "colours": "black, white, cream, gold, brick, red, orange, green, teal, indigo, blue, purple, pink, brown, grey"
};
if (typeof window !== 'undefined') window.ClothCodePage = data;
if (typeof module !== 'undefined') module.exports = data;
})();
