"use strict";
const ease = "cubic-bezier(.21,.77,.16,1)";
const anim = (node, frames, ms = 550, delay = 0) =>
  node.animate(frames, {
    duration: reduceMotion() ? 0 : ms,
    delay: reduceMotion() ? 0 : delay,
    easing: ease,
    fill: "backwards",
  });
function projectView(n) {
  const p = projects[n];
  copy(
    "<h2>" +
      p.heading +
      '</h2><div class="narrative">' +
      p.story.map((s) => "<p>" + s + "</p>").join("") +
      '</div><a class="launch" href="' +
      sites[n] +
      '" target="_blank" rel="noopener"><img src="assets/projects/' +
      p.asset +
      '" alt=""><span>' +
      p.link +
      "</span>" +
      icon("chain") +
      "</a>",
    "project",
  );
  hit.hidden = true;
}
function focusPrint() {
  stage.innerHTML =
    '<section class="focusPrint"><button aria-label="Previous design" id="prev">Previous</button><figure><img alt=""><figcaption></figcaption></figure><button id="next" aria-label="Next design">Next</button></section>';
  const set = (i) => {
    const direction = i < choice ? -1 : 1;
    choice = (i + art.length) % art.length;
    const a = art[choice],
      img = $(".focusPrint img");
    img.src = "assets/archive/" + a[0] + ".webp";
    img.alt = a[1] + " " + a[2];
    dust.change($("figcaption"), a[1] + " · " + a[2], direction);
    anim(
      img,
      [
        { opacity: 0.1, scale: ".96" },
        { opacity: 1, scale: "1" },
      ],
      580,
    );
  };
  bind("#next", () => set(choice + 1));
  bind("#prev", () => set(choice - 1));
  set(choice);
}
function detachBoard() {
  const board = $(".starboard");
  if (!board) return;
  board.remove();
}

// The eight perimeter squares of a 3×3 board form a closed knight's tour.
function activateBoard() {
  if ($(".starboard")) {
    $(".starboard .leave").click();
    return;
  }
  hit.hidden = true;
  cosmos.target("trail");
  const board = document.createElement("section");
  board.className = "starboard";
  board.innerHTML =
    '<div class="field"><svg viewBox="0 0 200 200" preserveAspectRatio="none" aria-hidden="true"><g class="gridlines"><path d="M20 20H180V180H20ZM100 20V180M20 100H180"/></g><g class="tracks"></g></svg></div><div class="instruction" role="status"></div><button class="leave" aria-label="Return to knight">' +
    icon("close") +
    "</button>";
  stage.append(board);
  const field = $(".field", board),
    caption = $(".instruction", board),
    points = [],
    btns = [];
  const reset = () => {
    detachBoard();
    hit.hidden = false;
    cosmos.target("after-hours");
    hit.focus({ preventScroll: true });
  };
  $(".leave", board).onclick = reset;
  for (let i = 0; i < 9; i++)
    if (i !== 4) {
      const x = i % 3,
        y = (i / 3) | 0;
      let b = document.createElement("button");
      b.setAttribute("aria-label", "Star " + "abc"[x] + (3 - y));
      b.style.left = 10 + 40 * x + "%";
      b.style.top = 10 + 40 * y + "%";
      b.className = "spark";
      field.append(b);
      btns.push(b);
      b.innerHTML = icon("star") + "<span>♞</span>";
      points.push([x, y]);
      anim(
        b,
        [
          { opacity: 0, scale: ".2" },
          { opacity: 1, scale: "1" },
        ],
        640,
        i * 55,
      );
    }
  let path = [0],
    error;
  function status() {
    if (!board.isConnected) return;
    caption.innerHTML =
      path.length === 8
        ? "Eight stars linked. <button>Again</button>"
        : path.length === 1
          ? "Move the knight to a glowing star."
          : "<span>" + path.length + " / 8 stars</span><button>Undo</button>";
    let undo = $("button", caption);
    if (undo)
      undo.onclick = () => {
        if (path.length === 8) path = [0];
        else path.pop();
        update();
      };
  }
  const valid = (j) => {
    const [x, y] = points[j],
      [u, v] = points[path.at(-1)];
    return (x - u) ** 2 + (y - v) ** 2 === 5 && !path.includes(j);
  };
  function update() {
    clearTimeout(error);
    btns.forEach((b, j) => {
      b.classList.toggle("current", j === path.at(-1));
      b.classList.toggle("lit", path.includes(j));
      b.classList.toggle("possible", valid(j));
      b.setAttribute(
        "aria-label",
        "abc"[points[j][0]] +
          (3 - points[j][1]) +
          (j === path.at(-1)
            ? ", knight"
            : valid(j)
              ? ", possible move"
              : path.includes(j)
                ? ", visited"
                : ""),
      );
    });
    $(".tracks", field).innerHTML = path
      .slice(1)
      .map((j, i) => {
        const a = points[path[i]],
          b = points[j];
        return (
          '<line x1="' +
          (20 + a[0] * 80) +
          '" y1="' +
          (20 + a[1] * 80) +
          '" x2="' +
          (20 + b[0] * 80) +
          '" y2="' +
          (20 + b[1] * 80) +
          '"/>'
        );
      })
      .join("");
    const line = $(".tracks line:last-child", field);
    if (line)
      anim(
        line,
        [
          { strokeDasharray: "200", strokeDashoffset: 200 },
          { strokeDasharray: "200", strokeDashoffset: 0 },
        ],
        490,
      );
    if (path.length === 8) {
      ping(1);
      anim(
        field,
        [{ filter: "brightness(1)" }, { filter: "brightness(3)" }, { filter: "brightness(1)" }],
        1600,
      );
    }
    status();
  }
  btns.forEach(
    (b, i) =>
      (b.onclick = () => {
        if (path.length === 8) return;
        if (valid(i)) {
          path.push(i);
          ping(1);
          update();
        } else {
          anim(b, [{ translate: "-60% -50%" }, { translate: "-40% -50%" }, { translate: "-50% -50%" }], 270);
          caption.textContent = path.includes(i)
            ? "Pick an unvisited star."
            : "Two squares along, one across.";
          clearTimeout(error);
          error = setTimeout(status, 2200);
        }
      }),
  );
  update();
  btns[0].focus({ preventScroll: true });
  anim(
    field,
    [
      { opacity: 0, rotate: "-12deg", scale: ".72" },
      { opacity: 1, rotate: "0deg", scale: "1" },
    ],
    1030,
  );
}
