// Gambar wayang kulit (gunungan, satria, putri) di canvas: kulit berprada emas dengan tatahan berlubang.
type Ctx = CanvasRenderingContext2D;
const INK = "#24100a", GOLD = "#e9b04a", LIGHT = "#f8d88a", RED = "#a3281c", DEEP = "#5d1a12", SKIN = "#f0c468", GREEN = "#2f5b45";

function sheet(w: number, h: number, paint: (ctx: Ctx) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.lineJoin = ctx.lineCap = "round";
  paint(ctx);
  return canvas;
}
function part(ctx: Ctx, d: string, fill: string, line = 5) {
  const p = new Path2D(d);
  ctx.fillStyle = fill;
  ctx.fill(p);
  ctx.strokeStyle = INK;
  ctx.lineWidth = line;
  ctx.stroke(p);
  return p;
}
function line(ctx: Ctx, d: string, color: string, width: number) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(new Path2D(d));
}
/** Tatahan: deretan lubang kecil yang tembus cahaya. */
function pierce(ctx: Ctx, d: string, size = 5, gap = 13) {
  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  ctx.setLineDash([0.1, gap]);
  ctx.lineWidth = size;
  ctx.stroke(new Path2D(d));
  ctx.restore();
}
function curl(ctx: Ctx, x: number, y: number, r: number, turn: number, color: string, flip = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(flip, 1);
  ctx.strokeStyle = INK;
  for (const [c, w] of [[INK, r * 0.46], [color, r * 0.28]] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.beginPath();
    for (let a = 0; a < 7.4; a += 0.2) ctx.lineTo(Math.cos(a) * r * (1 - a / 9), Math.sin(a) * r * (1 - a / 9));
    ctx.stroke();
  }
  ctx.restore();
}

/** Setengah gunungan (sisi kanan); sumbu tengah di x = 0. Dicerminkan untuk sisi kiri. */
export const gununganHalf = () => sheet(512, 1536, (ctx) => {
  const edge = "M0 6 C18 90 54 170 120 270 C220 420 420 560 468 830 C492 980 430 1090 372 1180 C338 1234 330 1290 352 1392 L0 1392 Z";
  const outline = part(ctx, edge, DEEP, 12);
  ctx.save();
  ctx.clip(outline);
  const glow = ctx.createRadialGradient(0, 760, 60, 0, 760, 760);
  glow.addColorStop(0, "#c8452a");
  glow.addColorStop(0.55, "#8c2619");
  glow.addColorStop(1, "#4c150e");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 1400);
  // Pohon hayat: dahan melengkung dengan daun dan sulur
  const limbs = [[1010, 320, 900], [900, 375, 790], [790, 345, 660], [680, 280, 545], [570, 200, 440], [460, 120, 340]];
  for (const [y0, x1, y1] of limbs) {
    const d = `M0 ${y0} C${x1 * 0.35} ${y0 - 10} ${x1 * 0.75} ${y0 - 30} ${x1} ${y1}`;
    line(ctx, d, INK, 22);
    line(ctx, d, GOLD, 12);
    for (let i = 1; i <= 5; i++) {
      const t = i / 5, x = x1 * (0.18 + t * 0.8), y = y0 - (y0 - y1) * t * t;
      curl(ctx, x, y - 34, 19 + 5 * t, -1.2 + t, i % 2 ? LIGHT : GOLD);
      ctx.save();
      ctx.translate(x - 16, y + 30);
      ctx.rotate(0.6 + t * 0.5);
      for (const a of [-0.7, 0, 0.7]) {
        ctx.save();
        ctx.rotate(a);
        part(ctx, "M0 0 C10 10 10 30 0 44 C-10 30 -10 10 0 0Z", a ? GREEN : LIGHT, 3);
        ctx.restore();
      }
      ctx.restore();
    }
  }
  line(ctx, "M0 1080 L0 120", INK, 60);
  line(ctx, "M0 1080 L0 120", GOLD, 40);
  for (let y = 200; y < 1060; y += 56) part(ctx, `M0 ${y} C26 ${y + 10} 26 ${y + 34} 0 ${y + 46}Z`, RED, 3);
  // Burung merak di dahan
  part(ctx, "M196 716 C226 690 262 700 268 728 C300 724 346 742 366 790 C326 786 296 782 270 764 C246 784 206 770 196 716Z", "#3c7a6a", 5);
  part(ctx, "M196 720 C180 700 182 676 202 668 C214 664 224 674 220 686 L204 692 C208 702 214 710 222 716Z", LIGHT, 4);
  // Gapura dan rumah joglo di kaki pohon
  part(ctx, "M0 1060 L84 1060 C120 1092 176 1110 232 1112 L232 1142 L0 1142Z", GOLD, 6);
  part(ctx, "M0 1142 L196 1142 L196 1320 L0 1320Z", RED, 6);
  part(ctx, "M0 1172 L104 1172 L104 1320 L0 1320Z", LIGHT, 5);
  line(ctx, "M14 1186 L14 1310 M52 1186 L52 1310 M90 1186 L90 1310 M0 1216 L104 1216 M0 1268 L104 1268", DEEP, 5);
  for (const x of [128, 172]) line(ctx, `M${x} 1150 L${x} 1316`, GOLD, 16);
  part(ctx, "M0 1320 L250 1320 L250 1346 L0 1346Z", GOLD, 5);
  part(ctx, "M0 1346 L300 1346 L300 1392 L0 1392Z", DEEP, 5);
  // Singa penjaga
  part(ctx, "M246 1318 C244 1280 258 1246 286 1234 C276 1214 290 1190 316 1192 C338 1194 346 1214 338 1232 C352 1256 344 1292 340 1318Z", LIGHT, 5);
  curl(ctx, 300, 1276, 16, 0, RED);
  // Bingkai
  ctx.restore();
  const inner = "M0 84 C16 130 50 200 106 292 C204 440 394 576 438 834 C458 966 404 1066 348 1156";
  line(ctx, inner, INK, 22);
  line(ctx, inner, GOLD, 13);
  pierce(ctx, "M6 40 C30 120 62 190 114 280 C212 430 408 568 453 832 C475 972 417 1078 360 1168", 8, 19);
  pierce(ctx, inner, 5, 15);
  for (const [y0, x1, y1] of limbs) pierce(ctx, `M34 ${y0 + 26} C${x1 * 0.4} ${y0 + 20} ${x1 * 0.75} ${y0 + 4} ${x1 - 8} ${y1 + 38}`, 7, 18);
  pierce(ctx, "M14 1082 L80 1082 C118 1112 170 1126 224 1127", 5, 14);
  pierce(ctx, "M116 1332 L244 1332 M10 1370 L290 1370", 6, 17);
});

function batik(ctx: Ctx, path: Path2D, base: string) {
  ctx.save();
  ctx.clip(path);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 640, 1100);
  ctx.fillStyle = LIGHT;
  for (let y = 440; y < 1000; y += 34) for (let x = (y / 34) % 2 ? 0 : 17; x < 640; x += 34) {
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(k * 1.571 + 0.785) * 8, y + Math.sin(k * 1.571 + 0.785) * 8, 6.5, 3.2, k * 1.571 + 0.785, 0, 7);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.stroke(path);
}
function face(ctx: Ctx) {
  part(ctx, "M272 218 C268 182 296 158 332 164 C352 170 366 186 378 204 L428 250 C418 258 400 255 386 253 C391 262 383 269 372 268 C375 279 360 287 344 283 C312 286 278 266 272 218Z", SKIN, 4);
  line(ctx, "M336 203 C350 203 366 211 378 223", INK, 5);
  line(ctx, "M334 189 C350 186 364 194 374 205", INK, 3.5);
  line(ctx, "M366 262 C356 262 348 258 344 251", RED, 4);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(358, 212, 4.5, 0, 7);
  ctx.fill();
}
function neck(ctx: Ctx) {
  part(ctx, "M250 344 C256 304 268 276 284 250 L330 272 C318 298 312 320 312 346Z", SKIN, 4);
}

/** Satria (pengantin pria), menghadap kanan. Kaki di y = 1000. */
export const satria = () => sheet(640, 1024, (ctx) => {
  ctx.translate(50, 20);
  // Keris di punggung
  part(ctx, "M196 470 C170 486 140 486 118 462 C128 450 146 452 152 440 C168 452 186 452 204 448Z", GOLD, 4);
  // Kaki
  part(ctx, "M214 620 C206 730 182 836 150 936 L136 966 L236 968 C238 952 204 946 184 934 C222 836 256 730 268 630Z", SKIN);
  part(ctx, "M278 620 C310 716 330 820 334 936 L328 964 L430 966 C432 950 396 944 370 932 C372 810 358 706 332 606Z", SKIN);
  for (const d of ["M152 912 L192 922", "M332 914 L372 914"]) { line(ctx, d, INK, 18); line(ctx, d, LIGHT, 11); }
  // Dodot (kain batik) dengan ekor
  batik(ctx, new Path2D("M204 520 C184 600 124 688 52 790 C92 818 142 792 172 750 C186 790 232 772 254 734 C284 786 348 770 362 706 C364 640 338 570 310 520Z"), DEEP);
  part(ctx, "M236 528 C230 610 236 700 222 812 C246 826 270 818 280 796 C290 700 284 610 290 528Z", GOLD, 5);
  line(ctx, "M258 548 L252 800", RED, 9);
  // Badan
  part(ctx, "M170 348 C206 320 300 318 344 350 C336 396 302 432 296 482 C296 506 304 520 312 538 L202 538 C210 508 214 482 206 450 C196 412 174 388 170 348Z", SKIN);
  neck(ctx);
  // Kalung, sabuk, praba
  part(ctx, "M208 336 C226 388 290 394 320 340 C326 404 284 440 262 440 C236 438 204 398 208 336Z", GOLD, 4);
  part(ctx, "M250 392 C256 382 274 382 280 392 C280 410 270 420 265 424 C258 420 250 410 250 392Z", RED, 3);
  part(ctx, "M194 506 L318 506 L326 548 L190 548Z", RED, 5);
  part(ctx, "M236 500 L284 500 L290 554 L230 554Z", GOLD, 4);
  face(ctx);
  // Gelung supit urang dan jamang
  part(ctx, "M278 250 C216 252 162 204 168 134 C174 62 246 18 318 42 C364 60 372 118 334 134 C308 144 286 124 296 102 C272 96 250 116 254 148 C260 172 300 158 340 164 C306 176 286 204 278 250Z", INK, 4);
  line(ctx, "M188 150 C188 92 240 52 304 64", GOLD, 5);
  line(ctx, "M214 168 C206 122 240 88 284 86", GOLD, 4);
  part(ctx, "M268 176 C292 150 330 144 362 162 L352 178 C326 168 300 174 280 196Z", GOLD, 4);
  for (const [x, y] of [[292, 158], [318, 150], [344, 152]]) part(ctx, `M${x - 9} ${y + 8} L${x + 2} ${y - 18} L${x + 11} ${y + 6}Z`, LIGHT, 3);
  part(ctx, "M280 226 C246 222 218 196 222 160 C250 172 276 192 290 222Z", GOLD, 4);
  part(ctx, "M282 232 C270 250 270 268 280 284 C292 272 296 252 292 234Z", RED, 3);
  curl(ctx, 176, 214, 24, 0.6, GOLD, -1);
  curl(ctx, 150, 170, 18, 1.2, LIGHT, -1);
  pierce(ctx, "M196 172 C186 112 236 70 300 74", 4.5, 12);
  pierce(ctx, "M216 356 C236 404 290 406 314 358", 4, 11);
  pierce(ctx, "M198 516 L230 516 M292 516 L318 516 M198 538 L230 538 M292 538 L320 538", 4.5, 11);
  pierce(ctx, "M244 560 L236 800 M274 560 L270 796", 4.5, 13);
  pierce(ctx, "M196 560 C170 640 120 716 72 786 M320 560 C344 620 352 660 350 704", 5, 14);
});

/** Putri (pengantin wanita), digambar menghadap kanan lalu dicerminkan di adegan. */
export const putri = () => sheet(640, 1024, (ctx) => {
  ctx.translate(50, 20);
  // Rambut terurai
  part(ctx, "M258 210 C196 250 158 330 168 440 C176 470 196 470 204 446 C214 380 238 320 282 280Z", INK, 4);
  // Kain panjang dan sampur
  part(ctx, "M180 928 L166 966 L262 968 C262 952 230 946 214 930Z M286 930 L282 966 L374 968 C374 952 342 946 322 930Z", SKIN, 4);
  batik(ctx, new Path2D("M204 520 C176 640 176 780 136 934 C206 962 300 962 366 936 C340 800 344 640 312 520Z"), RED);
  part(ctx, "M196 528 C150 620 120 720 64 800 C84 836 120 836 142 808 C172 730 200 640 232 548Z", GREEN, 5);
  part(ctx, "M244 530 C240 660 240 790 226 936 C250 946 278 946 296 938 C292 790 292 660 288 530Z", GOLD, 5);
  line(ctx, "M265 552 L260 920", DEEP, 9);
  // Badan dan kemben
  part(ctx, "M186 350 C214 324 298 322 332 352 C326 392 300 430 296 480 C296 506 304 520 312 538 L202 538 C210 508 214 482 208 452 C200 416 188 390 186 350Z", SKIN);
  part(ctx, "M196 400 C232 416 290 416 322 398 C316 430 298 450 296 482 C296 506 304 520 312 538 L202 538 C210 508 214 482 208 452 C204 432 198 416 196 400Z", DEEP, 4);
  neck(ctx);
  part(ctx, "M220 338 C236 384 286 386 310 342 C314 388 284 414 264 414 C242 412 220 384 220 338Z", GOLD, 4);
  part(ctx, "M194 506 L318 506 L324 544 L192 544Z", GOLD, 5);
  face(ctx);
  // Sanggul dan mahkota
  part(ctx, "M282 246 C232 258 192 232 192 190 C192 142 240 118 284 134 C316 144 326 158 344 164 C308 174 290 204 282 246Z", INK, 4);
  part(ctx, "M214 150 C206 96 232 60 262 22 C276 62 310 76 330 120 C340 138 350 150 366 162 L352 180 C318 162 276 160 240 178Z", GOLD, 5);
  part(ctx, "M246 148 C242 116 252 92 264 66 C276 94 292 112 300 144 C282 140 264 142 246 148Z", RED, 4);
  for (const [x, y] of [[222, 134], [316, 128], [342, 148]]) part(ctx, `M${x - 10} ${y + 10} L${x} ${y - 22} L${x + 11} ${y + 8}Z`, LIGHT, 3);
  part(ctx, "M284 226 C254 226 228 204 230 172 C256 182 280 198 294 222Z", LIGHT, 4);
  part(ctx, "M286 232 C276 250 276 266 284 280 C296 270 298 252 296 234Z", RED, 3);
  for (const [x, y] of [[196, 250], [184, 292], [178, 336], [176, 380]]) part(ctx, `M${x - 11} ${y} C${x - 11} ${y - 14} ${x + 11} ${y - 14} ${x + 11} ${y} C${x + 11} ${y + 14} ${x - 11} ${y + 14} ${x - 11} ${y}Z`, "#fff6df", 3);
  pierce(ctx, "M226 152 C222 108 240 76 260 48 M276 60 C296 88 318 104 338 146", 4.5, 12);
  pierce(ctx, "M228 356 C244 394 284 396 304 358", 4, 11);
  pierce(ctx, "M200 525 L314 525", 5, 12);
  pierce(ctx, "M252 560 L240 924 M280 560 L284 924", 4.5, 13);
  pierce(ctx, "M200 560 C160 650 130 740 84 808", 5, 14);
  pierce(ctx, "M196 580 C180 700 176 810 152 922 M322 570 C336 690 334 810 352 922", 5, 15);
});

/** Lengan atas: bahu di (40, 30), siku di (40, 250). */
export const upperArm = () => sheet(80, 280, (ctx) => {
  part(ctx, "M22 22 C40 8 60 18 60 40 C58 120 54 190 50 252 C46 266 34 266 30 252 C26 190 20 110 22 22Z", SKIN, 4);
  part(ctx, "M18 96 C32 80 52 80 62 96 L60 130 L20 130Z", GOLD, 4);
  pierce(ctx, "M28 108 L56 108", 4, 9);
});
/** Lengan bawah dengan jari lentik: siku di (40, 24), ujung jari ke bawah. */
export const foreArm = () => sheet(110, 320, (ctx) => {
  part(ctx, "M28 22 C40 10 54 18 54 32 C54 100 52 150 52 198 C62 212 74 226 92 236 C82 240 70 236 62 230 C72 254 82 278 80 300 C68 288 58 270 52 252 C52 272 50 290 42 306 C36 288 36 264 38 244 C30 226 32 212 34 198 C30 140 24 80 28 22Z", SKIN, 4);
  part(ctx, "M28 158 L60 158 L60 190 L30 190Z", GOLD, 4);
  pierce(ctx, "M36 174 L56 174", 4, 9);
});
