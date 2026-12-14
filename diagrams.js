// Picture guides. Each panel is "Caption|shape; shape; ..." on a 100 x 100 grid (0,0 = top left).
//   r x y w h [color]      rectangle          c x y r [color]        circle
//   e x y rx ry [color]    oval               p x,y x,y x,y [color]  filled shape
//   l x,y x,y ...          line               q x1 y1 cx cy x2 y2    curve (color = line color)
//   Q x1 y1 cx cy x2 y2    filled curve
//   f x1 y1 x2 y2          fold line          a x1 y1 x2 y2          arrow
//   t x y words            label
// colors: y r b g p o w n s k
const DIAGRAMS = {};

function drawPanel(spec) {
  const num = s => s.split(/[ ,]+/).map(Number);
  return spec.split(";").map(s => s.trim()).filter(Boolean).map(cmd => {
    const [op, ...w] = cmd.split(/\s+/);
    if (op === "t") return `<text x="${+w[0]}" y="${+w[1]}">${w.slice(2).join(" ")}</text>`;
    const color = /^[yrbgpownsk]$/.test(w[w.length - 1]) ? w.pop() : "";
    // lines and open curves take the color as a stroke; everything else is filled
    const cls = color ? ` class="${op === "l" || op === "q" ? "s" : "c"}-${color}"` : "";
    const n = num(w.join(" "));
    const pts = () => w.join(" ");
    switch (op) {
      case "r": return `<rect x="${n[0]}" y="${n[1]}" width="${n[2]}" height="${n[3]}" rx="1.5"${cls}/>`;
      case "c": return `<circle cx="${n[0]}" cy="${n[1]}" r="${n[2]}"${cls}/>`;
      case "e": return `<ellipse cx="${n[0]}" cy="${n[1]}" rx="${n[2]}" ry="${n[3]}"${cls}/>`;
      case "p": return `<polygon points="${pts()}"${cls}/>`;
      case "l": return `<polyline points="${pts()}"${cls}/>`;
      case "q": return `<path d="M${n[0]} ${n[1]}Q${n[2]} ${n[3]} ${n[4]} ${n[5]}"${cls}/>`;
      case "Q": return `<path d="M${n[0]} ${n[1]}Q${n[2]} ${n[3]} ${n[4]} ${n[5]}Z"${cls}/>`;
      case "f": return `<path class="fold" d="M${n[0]} ${n[1]}L${n[2]} ${n[3]}"/>`;
      case "a": {
        const [x1, y1, x2, y2] = n, t = Math.atan2(y2 - y1, x2 - x1);
        const tip = d => `${(x2 - 6 * Math.cos(t + d)).toFixed(1)} ${(y2 - 6 * Math.sin(t + d)).toFixed(1)}`;
        return `<path class="arrow" d="M${x1} ${y1}L${x2} ${y2}M${tip(0.5)}L${x2} ${y2}L${tip(-0.5)}"/>`;
      }
      default: throw new Error("Unknown shape: " + cmd);
    }
  }).join("");
}

function drawDiagram(id) {
  if (!DIAGRAMS[id]) return "";
  return `<h3>Picture guide</h3><ol class="panels">` + DIAGRAMS[id].map(panel => {
    const [caption, spec] = panel.split("|");
    return `<li><svg viewBox="0 0 100 100" role="img" aria-label="${caption.replace(/"/g, "&quot;")}">${drawPanel(spec)}</svg><span>${caption}</span></li>`;
  }).join("") + `</ol>`;
}
