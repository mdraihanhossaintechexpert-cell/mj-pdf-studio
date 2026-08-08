# MJ PDF Studio

A premium, fully client-side PDF editor and document toolkit — built with Next.js 16, React 19, TypeScript, and Tailwind CSS. Every tool runs entirely in the browser: files are never uploaded to a server.

## Features

**PDF Editor** (`/editor`)
- Upload & preview PDFs, with a thumbnail sidebar for multi-page navigation
- Add, edit, and drag text boxes (font family, size, weight, italics, alignment, color)
- Add, drag, resize, and rotate images
- Highlight tool (click-drag rectangles)
- Freehand draw tool
- Eraser tool (click or drag over a highlight/drawing stroke to remove it)
- Undo / redo (full history stack)
- Rotate pages, delete/restore pages, drag-to-reorder pages
- Zoom in/out, fit-to-width
- Layers panel (visibility, lock, z-order, delete) and Properties panel per-layer
- Save progress to the browser (localStorage) or export/download the final PDF

**Extra Tools** (`/tools/...`)
- Merge PDF — combine multiple PDFs, reorder before merging
- Split PDF — custom page ranges or split into one file per page (zipped)
- Compress PDF — 3 compression levels (rasterizes pages to re-encoded JPEGs; best for scanned/image-heavy PDFs — see note below)
- JPG/PNG to PDF — combine images into one PDF, reorderable
- PDF to JPG/PNG — export every page as an image (zipped for multi-page)
- Image Compressor — quality-based image compression
- Image Resize — resize with optional aspect-ratio lock

## Tech Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS · pdfjs-dist (rendering) · pdf-lib (editing/export) · react-icons · react-draggable · react-dropzone · framer-motion · JSZip

## Getting Started

```bash
npm install
npm run dev
```

Open http://localhost:3000.

```bash
npm run build
npm start
```

## Project Structure

```
app/                  Routes (App Router): dashboard, /editor, /tools/*
components/
  common/              Reusable UI primitives (Button, Card, Modal, Dropzone, ...)
  pdfEditor/            Editor-specific components (Toolbar, PdfCanvas, layers, panels)
lib/
  pdf/                  PDF engine: rendering (pdfjs), export (pdf-lib), merge/split/compress/convert
  utils/                 File, image, zip, and download helpers
hooks/                 useHistory (undo/redo), useZoom, useDropzoneUpload
context/               EditorContext, ThemeContext, ToastContext
types/                  Shared TypeScript types
```

## Architecture Notes

- **Rendering vs. editing** are deliberately split: `pdfjs-dist` rasterizes pages for on-screen preview and thumbnails; `pdf-lib` performs the actual, lossless edits (text/image/highlight/drawing placement, page rotation/deletion/reordering) when you export, so your exported PDF keeps selectable text and vector quality wherever the original did — the canvas preview is just a preview.
- **Undo/redo** is a generic `useHistory<T>` hook wrapping the editor's document state (pages + layers), with a capped history stack.
- **Coordinates**: layers are stored in unrotated PDF-point space; page rotation is applied as a CSS transform for preview and as a real PDF rotation flag on export, so the two stay visually consistent without needing to re-map every layer's coordinates on each rotation.
- **Save vs. Export**: "Save" persists your working state (pages/layers/PDF bytes) to `localStorage` so you can resume later in the same browser. "Export"/"Download" bakes everything into a final PDF via pdf-lib.

## Known Limitations (by design)

- **Compress PDF** works by re-rendering each page to a JPEG at a reduced scale/quality and rebuilding the PDF from those images. This shrinks file size effectively for scanned or image-heavy documents, but it rasterizes the page — selectable text becomes part of the image. This is a deliberate, disclosed trade-off; true text-preserving PDF compression (font subsetting, stream re-encoding, deduplication) is a much larger undertaking than fits a client-side single-pass tool.
- **PDF page rendering** uses `pdfjs-dist` with its worker script loaded from a CDN (`cdnjs.cloudflare.com`) for simplicity — an internet connection is required for the PDF preview/editor to render pages. Swap `lib/pdf/pdfRender.ts`'s `configureWorker()` to point at a locally bundled worker (copy `pdf.worker.min.mjs` into `/public`) if you need a fully offline build.
- **Saved projects** are stored in `localStorage`, which has a browser-enforced size ceiling (typically 5–10MB). Very large PDFs may fail to save locally; "Export/Download" has no such limit since it streams directly to a file download.

## A Note on This Build

This project was generated in a sandboxed environment without outbound network access, so `npm install` / `npm run build` could not be executed here to produce a verified, zero-error build log. Every file was hand-reviewed for correctness (imports, TypeScript types, React/DOM interaction bugs — including a couple of real bugs caught and fixed during review: a `Partial<union>` typing issue on layer updates, and a `react-draggable` controlled-position/transform conflict). A follow-up audit pass added the Eraser tool and a working Font family selector (wired through to the pdf-lib export engine, not just the on-screen preview) and re-checked the project for placeholders, duplicate imports, and dangling TODOs. Please run `npm install && npm run build` after unzipping to get a definitive, environment-verified build — if anything surfaces, it should be minor (e.g. a dependency version bump) rather than structural.

## License

MIT — build on this freely.
