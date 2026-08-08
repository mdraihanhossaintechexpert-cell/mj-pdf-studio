"use client";

import { Document, Page, pdfjs } from "react-pdf";
import TextEditor from "./TextEditor";

// PDF Worker
pdfjs.GlobalWorkerOptions.workerSrc =
  `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

type Props = {
  file: File | null;
  selectedPage: number;
};

export default function Preview({
  file,
  selectedPage,
}: Props) {
  if (!file) {
    return (
      <div className="flex-1 flex items-center justify-center bg-gray-100">
        <h2 className="text-2xl text-gray-500">
          No PDF Selected
        </h2>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto bg-gray-200 flex justify-center p-6">
      <div className="relative">
        <Document
          file={file}
          loading={<p>Loading PDF...</p>}
          error={<p>Failed to load PDF.</p>}
        >
          <Page
            pageNumber={selectedPage}
            width={700}
          />
        </Document>

        <TextEditor
          text="Hello World"
          x={100}
          y={100}
        />
      </div>
    </div>
  );
}