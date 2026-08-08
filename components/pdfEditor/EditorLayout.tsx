"use client";

import { useState } from "react";
import Toolbar from "./Toolbar";
import PageSidebar from "./PageSidebar";
import Preview from "./Preview";
import StatusBar from "./StatusBar";

type Props = {
  file: File | null;
  setFile: React.Dispatch<React.SetStateAction<File | null>>;
};

export default function EditorLayout({
  file,
  setFile,
}: Props) {
  const [selectedPage, setSelectedPage] = useState(1);

  return (
    <section className="w-full mt-10">

      <div className="bg-slate-900 text-white rounded-t-xl px-4 py-3 flex justify-between items-center">
        <h2 className="text-xl font-bold">
          PDF Editor
        </h2>

        <Toolbar />
      </div>

      <div className="flex h-[650px]">

        <PageSidebar
          selectedPage={selectedPage}
          setSelectedPage={setSelectedPage}
        />

        <Preview
          file={file}
          selectedPage={selectedPage}
        />

      </div>

      <StatusBar />

    </section>
  );
}