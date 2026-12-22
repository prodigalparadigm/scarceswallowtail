# The Mon Frere film

`film-mon-frere.html`, at the top of the repo, plays it.

    beats.js     the scenes: captions, marks, where the camera looks, how long
    player.js    one clock that drives picture, captions, music and wind
    frame.css    one 16:9 frame    player.css  the page around it
    wind.js      the wind on the first street, made from noise, not a recording
    plates/      the pictures. name.svg is the still, name.fx.svg is what moves
    engine/      the code that draws them

To redraw a picture (needs numpy, scipy, numba and contourpy):

    cd engine
    python3 plates.py draft door     a quick look, in the temp folder
    python3 plates.py full door      the real one, into plates/
    python3 bundle.py                always after a full one: rebuilds plates/fx.js

`plates/butterfly.svg` is not redrawn by `plates.py`.

The pictures are concept sketches. Kathleen, 22 December 2026: "This is not
supposed to replace artists, it's just supposed to get people dreaming." So the
people stay a little strange and are nobody in particular, and any extra
realism goes to the grass, the wood, the light and the weather.
