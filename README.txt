Mohammed Nihal · Stardust
Personal portfolio

Run
Extract the ZIP and serve its folder with any static web server.
For a local preview, run python3 -m http.server 8000 in the extracted
folder and visit http://localhost:8000/ in a browser. No build step.
Opening index.html directly also works in many browsers. Some block
pixel access to local images, so the terrain particles need a server.

Publish on GitHub Pages
1. Open the devnihal.github.io repository. Under Settings > Pages, check
   the existing publishing source. If the site already publishes from a
   branch, keep the same branch and folder. For a new branch deployment,
   select Deploy from a branch, main and / (root), then save.
2. Put index.html, all CSS and JS files and the entire assets directory
   together in the publishing folder. Keep the files at this level.
   Preserve any repository settings and existing workflow files.
3. Commit and push. Once Pages finishes deploying, open both links.
   https://devnihal.github.io/
   https://devnihal.github.io/assets/nihal-eclipse.jpg
4. Test the homepage URL in the LinkedIn Post Inspector or the Facebook
   Sharing Debugger. Request a fresh preview if an old card appears.

Social previews
index.html includes static Open Graph and X card tags. The canonical URL
and image URLs point to https://devnihal.github.io/. The 1200 by 630
JPEG lives at assets/nihal-eclipse.jpg. No third-party image host is
needed. If you change the domain, update all absolute URLs in the head.
For later image revisions, use a new filename and change both image tags.

Controls
Three lights orbit for at least 3.2 seconds while the page loads.
The circular burst reaches all four corners. The grains slow to the
top of their arcs, fall inward, then turn toward the page.
Direct links open the requested section after the intro. With reduced
motion enabled, three stationary dots appear during loading.
The signature draws once. Move over the ink to catch the light.
Move across headings and links to scatter the letters into dust.
Tap the signature to return Home. Use the top links, wheel, swipe or
arrow keys to explore. Tap the eclipse to release a solar flare.
Tap near the rim to choose the launch point. The grains arc back to
the surface and the rim fills in on its own.
The pause control stops motion. Sound starts off.
In Gallery, drag or use Previous and Next. The grains of each caption
form the next one. Select the centered design to enlarge the artwork.
Escape or Return takes you back.
Drag or tap the globe in About to turn the Earth. The light marks Kerala.
In Contact, the envelope and the address open your email app. The
small icon beside the address copies the address to your clipboard.
A checkmark confirms a successful copy. If clipboard access fails,
the site selects the address for manual copying.

Music studio
Open About, then After hours. Select FL Studio or the strawberry.
Direct link after publishing: https://devnihal.github.io/#after-hours/studio
The entrance sound follows the portfolio sound switch. The instrument
plays on your own key presses, drum taps and transport commands.

Each visit starts with A fresh start, an empty four-bar composition.
Open the title to load one of Nihal's two lead transcriptions:
  Learner V2    8 bars, 130 BPM
  Feel          8 bars,  92 BPM
Both use editable notes and synthesised sounds. Neither needs an audio
file. The phrase lengths and patches approximate the supplied recordings.
Choose a drum pattern in Drums or tap the step grid. Use Shift to add a
softer hit. Draw notes in Piano roll, drag the ends to resize and move
the stems below the roll to change velocity. The arrows change pages.
Select Synth to shape the sound or Mixer to set channel levels and pan.

Drag the miniature keyboard to reach all 88 keys. Move across the main
keyboard to play. Change the typing octave with the minus/plus buttons.
On a US keyboard the white keys start on Z X C V B N M and Q W E R T Y U.
The raised keys start on S D G H J and 2 3 5 6 7. Play either row or both.
Press Space to play or pause. Record layers keyboard input onto the loop.

The disk icon offers a new composition, the last draft when available,
and one manually saved snapshot. Sessions stay in this browser on this
device and domain. Export MIDI for editable notes or WAV for the audio
mix. Choose After hours or press Escape to leave.
The motion setting also applies to the entrance and preset animations.

Edit
index.html        Header signature, Home, metadata, navigation and icons
style.css         Type, layout and responsive styles
scenes.css        Scene layouts, signature animation and transitions
earth.js          Natural Earth coastline, sphere geometry and Kerala light
motion.js         Pointer forces, WebGL 2 shaders and atmospheric effects
intro.js          Burst paths and destination sampling
sky.js            Camera, particle shapes, orbit timing and performance
dust.js           Dust effects for text and inline icons
site.js           Page content, navigation, gallery and contact actions
projects.js       Project descriptions, direct URLs and gallery order
interactions.js   Project pages, artwork focus and chess interaction
orchestra.js      Studio entry, route and sound handoff
stardrop.js       Strawberry and menu-to-note dust transitions
studio.js         Instrument controls and editors
studio.css        Layout and theme for the studio
synth.js          Lead transcriptions, synthesis, drums, MIDI and WAV
assets/           Fonts, licenses, original project marks and design work

The inline SVG masks in index.html draw the signature. The crown
and pen strokes have separate timings. Both SVG files share the
header outlines. WebGL 2 draws the opening burst
and sky particles on supported browsers. Canvas 2D handles the same
scene when WebGL 2 is unavailable.
assets/Nihal-Signature.svg uses white ink on a transparent background.
assets/Nihal-Signature-Black.svg uses black ink for light backgrounds.
The world map uses public domain Natural Earth land data distributed by
world-atlas. See assets/world-atlas-license.txt.
