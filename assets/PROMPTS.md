# 单词复习素材 · 2026-11-29
参考图为用户提供的 image(3).png 与 public/assets/shelf/prop-left-books-bottle.webp。
候选图 prop-candle-books-1.webp、-2.webp、-3.webp 共用以下生成提示，均待选择。原始透明 PNG 存放在 _originals/candle-options.png。候选图不在部署目录。
Transparent sprite sheet: three individual distinct candle-on-antique-books compositions in three equal columns, well separated by clear wide gutters. No background. Unlit short beeswax candle and brass candlestick on two leather books with delicate botanical twigs; NO FLAME (animated separately). Flat aligned base. Match uploaded preview and shelf prop, hand-painted gouache and ink storybook illustration, visible paper grain and soft brush texture, deep indigo and navy, muted teal, warm aged-parchment cream, antique gold line accents, slightly weathered edges, cozy and magical, painterly. No text, letters, logos, watermark, photorealism, 3D render, neon, modern objects, characters or brands. Landscape 3:1.
正式界面暂用占位道具 prop-candle-books.webp，由 _originals/prop-candle-books.svg 栅格化，火苗、熄灭后的烟独立用 CSS 绘制。icon-speaker.svg 为手工矢量图标。
card-parchment-large.webp、plaque-parchment-small.webp、button-paper-red.webp、button-paper-brown.webp、button-paper-green.webp 均为可替换的纹理占位。从现有书架羊皮纸取灰度纹理，重新配色并镜像拼接，原始 PNG 在 _originals 中。金角沿用书架文件。

## 笔记本 · 2026-11-29
参考 image(4).png 的封面和内页，以及书架书堆与单词页蜡烛素材。
候选：desk-bg-green、cover-leather-red、cover-emblem-castle-arch 各三个。
A 3x3 contact sheet of nine independent square texture and icon samples, no gutters needed. Row 1: three alternatives of forest green antique writing desk texture, flat overhead edge to edge. Row 2: three variants of deep oxblood leather texture flat edge to edge. Row 3: three different gold foil embossed emblem designs of imaginary gothic castle inside a pointed arch, stars and laurel, isolated on transparent background. Hand painted gouache and ink storybook, warm antique gold, visible grain. Use only the notebook panels of the proposal as reference, and match existing parchment prop. No text letters logo or watermark. Exact equal grid, no labels.
原始图：_originals/notebook-atlas.png。线上羊皮纸、深绿书桌、酒红皮面为书架纹理重新配色与镜像拼接的占位。其余 SVG 为手工占位插图和装订。


## 单词卡蜡烛 · 2026-11-30

参考图为本次对话的 `image.png`（单词卡右下角）和 `/assets/shelf/prop-left-books-bottle.webp`。三张 1200 × 900 透明 WebP 均为待选候选，占位用途，未接入正式页面。1448 × 1086 洋红底原图原样保存在 `_originals/`，文件名在候选名后加 `-magenta.png`。三个候选都包含画好的火焰。

### 共同提示词

Create one new isolated reusable game UI prop. First reference: use only the little candle-on-books in the lower-right of the big parchment card for its visual composition. Second reference: existing bookshelf asset, use as guide to painted paper texture, antique binding details, value and palette. Do not reproduce the UI, words, potion, letter, background, or watermark from any reference.
Style: hand-painted gouache and ink storybook illustration, visible paper grain and soft brush texture inside the silhouette, deep indigo and navy night palette, muted teal, warm aged-parchment cream, antique gold line accents, slightly weathered edges, cozy and magical, painterly, cohesive with both references. No text, no letters, no logos, no watermark, no photorealism, no 3D render, no neon colors in the subject, no modern objects.
A cozy small still-life for the lower-right corner of a card: one lit off-white beeswax candle with visible wick, wax drips and a warm golden flame, in a small handled antique brass chamberstick, resting on a compact stack of exactly two old leather-bound books (upper muted indigo with faint abstract antique gold ornaments, lower aged oxblood red) with a few delicate dried floral sprigs and tiny muted golden leaves curling around the base. Warm flame light on nearby objects, preserve a clean silhouette without a diffuse background glow or cast backdrop shadow. Three-quarter view with visible book spines and page edges. Leave padding at canvas edges; align base of books and sprigs to one flat horizontal baseline and keep full shapes inside the canvas with no cropped objects. All background pixels should be uniform pure chroma-key magenta #FF00FF, including gaps around thin twigs, no background texture, gradient, vignette or reflected magenta on the objects. Landscape 4:3, intended final canvas 1200×900. One composition only, no borders, no extra panels.

### 构图指示

- A `prop-candle-books-gouache-a.webp` — Composition A: closely match the first reference, candle just right of center, curled brass finger loop on the right, a loose sweep of sprigs to the left and fine warm gold linework.
- B `prop-candle-books-gouache-b.webp` — Composition B: a slightly wider, lower silhouette, plumper chamberstick on a pair of staggered books, small sprigs to either side, heavily brushed textures.
- C `prop-candle-books-gouache-c.webp` — Composition C: a slightly taller taper with an elegant old brass loop, richly weathered book covers, asymmetric tiny dried flowers and very delicate ink edges.

2026-11-30 选定 A。正式路径为 `public/assets/words/prop-candle-books.webp` 与 `docs/assets/words/prop-candle-books.webp`，文件均为 185,912 B。熄灭状态裁去同一插画的火焰，保留烛芯并显示原有烟动画。


## 笔记本 Set C · 2026-11-30

上线图来自第一轮候选，不重新生成。提示词、原图与裁切参考随第一轮候选包保存。

| 上线路径（assets/notebook） | 候选 | 字节 |
| --- | --- | ---: |
| desk-bg-green.webp | v1 | 199100 |
| cover-leather-red.webp | v3 | 305192 |
| cover-emblem-castle-arch.webp | v2 | 192518 |
| cover-laurel.webp | v1 | 170122 |
| ribbon-bookmark.webp | v2 | 27350 |
| rings-spiral-tile.webp | v1 | 74258 |
| page-parchment-left.webp | v2 | 230310 |
| page-parchment-right.webp | v2 | 228718 |
| corner-flowers-yellow-br.webp | v1 | 84682 |
| corner-flowers-yellow-bl.webp | v1 | 84178 |

右页与左下角花枝为镜像衍生。城堡徽章重新压缩至 200 KB 以下。其余候选继续保留在第一轮包的 `assets/_candidates/notebook/`。
