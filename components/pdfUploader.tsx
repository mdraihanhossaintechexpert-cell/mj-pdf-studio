"use client";

type Props = {
  file: File | null;
  setFile: React.Dispatch<React.SetStateAction<File | null>>;
};

export default function PdfUploader({
  file,
  setFile,
}: Props) {
  return (
    <section className="max-w-5xl mx-auto py-10">
      <div className="bg-slate-900 rounded-3xl p-8 text-center shadow-2xl">

        <h2 className="text-3xl font-bold text-white">
          Upload PDF
        </h2>

        <p className="text-gray-400 mt-2">
          Select a PDF file to continue
        </p>

        <input
          id="pdf"
          type="file"
          accept="application/pdf"
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) {
              setFile(e.target.files[0]);
            }
          }}
        />

        <label
          htmlFor="pdf"
          className="inline-block mt-6 px-8 py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-xl cursor-pointer"
        >
          Choose PDF
        </label>

        {file && (
          <div className="mt-6 text-white">
            <p>{file.name}</p>
            <p>{(file.size / 1024 / 1024).toFixed(2)} MB</p>
          </div>
        )}

      </div>
    </section>
  );
}