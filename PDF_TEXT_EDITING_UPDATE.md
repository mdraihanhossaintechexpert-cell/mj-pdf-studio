# PDF text editing update

The editor now extracts text runs from each loaded PDF page into editable text layers.

Implemented:
- Existing PDF text is extracted with PDF.js coordinates.
- Existing text appears as editable layers in the editor.
- Double-click an existing text run to edit it.
- Emptying an original text run removes it from the exported PDF.
- Export covers the original glyph area and draws the edited text in its place.
- Newly added text continues to work as before.

Note: PDF.js does not expose the original fill color reliably through `getTextContent()` alone, so extracted text defaults to black and common PDF fonts are mapped to Helvetica, Times-Roman, or Courier. The replacement method uses a white cover rectangle, so PDFs with non-white/complex backgrounds may need a more advanced content-stream redaction approach for pixel-perfect replacement.
