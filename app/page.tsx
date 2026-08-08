"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  FiEdit3,
  FiCopy,
  FiScissors,
  FiMinimize2,
  FiImage,
  FiFileText,
  FiCrop,
  FiZap,
  FiShield,
  FiCloud,
} from "react-icons/fi";
import { Dropzone } from "@/components/common/Dropzone";
import { ToolCard } from "@/components/common/ToolCard";
import { Card } from "@/components/common/Card";
import { setPendingFile } from "@/lib/utils/pendingFile";

const TOOLS = [
  {
    title: "PDF Editor",
    description: "Add text, images, highlights, and drawings to any PDF.",
    href: "/editor",
    Icon: FiEdit3,
    accent: "royal" as const,
  },
  {
    title: "Merge PDF",
    description: "Combine multiple PDF files into a single document.",
    href: "/tools/merge",
    Icon: FiCopy,
    accent: "gold" as const,
  },
  {
    title: "Split PDF",
    description: "Extract pages or split a PDF into separate files.",
    href: "/tools/split",
    Icon: FiScissors,
    accent: "royal" as const,
  },
  {
    title: "Compress PDF",
    description: "Reduce PDF file size while preserving quality.",
    href: "/tools/compress",
    Icon: FiMinimize2,
    accent: "gold" as const,
  },
  {
    title: "JPG to PDF",
    description: "Convert JPG and PNG images into a single PDF file.",
    href: "/tools/jpg-to-pdf",
    Icon: FiFileText,
    accent: "royal" as const,
  },
  {
    title: "PDF to JPG",
    description: "Export every page of a PDF as high-quality JPG images.",
    href: "/tools/pdf-to-jpg",
    Icon: FiImage,
    accent: "gold" as const,
  },
  {
    title: "Image Compressor",
    description: "Shrink image file sizes without losing visual quality.",
    href: "/tools/image-compress",
    Icon: FiZap,
    accent: "royal" as const,
  },
  {
    title: "Image Resize",
    description: "Resize images to exact dimensions or scale proportionally.",
    href: "/tools/image-resize",
    Icon: FiCrop,
    accent: "gold" as const,
  },
];

const FEATURES = [
  {
    icon: <FiShield size={18} />,
    title: "100% Private",
    text: "Files are processed locally in your browser — nothing is uploaded.",
  },
  {
    icon: <FiZap size={18} />,
    title: "Lightning Fast",
    text: "No server round-trips. Edit and export documents instantly.",
  },
  {
    icon: <FiCloud size={18} />,
    title: "Works Anywhere",
    text: "Fully responsive, installable, and works across every device.",
  },
];

export default function DashboardPage() {
  const router = useRouter();

  const handleFiles = (files: File[]) => {
    if (!files[0]) return;
    setPendingFile(files[0]);
    router.push("/editor");
  };

  return (
    <div className="bg-mesh">
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6 lg:px-8 lg:pt-24">
        <div className="mx-auto max-w-3xl text-center">
          <motion.span
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 rounded-full border border-gold-300/60 bg-gold-50/70 dark:bg-gold-500/10 px-4 py-1.5 text-xs font-semibold text-gold-700 dark:text-gold-300"
          >
            <FiZap size={13} /> Premium PDF tools, entirely in your browser
          </motion.span>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="mt-6 font-display text-4xl font-extrabold leading-tight tracking-tight text-royal-950 dark:text-white sm:text-5xl"
          >
            Every PDF tool you need,
            <br />
            <span className="text-gradient-royal-gold">beautifully done.</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mx-auto mt-5 max-w-xl text-base text-royal-500 dark:text-royal-300"
          >
            Edit, merge, split, compress, and convert your documents with a
            professional dashboard built for speed and precision.
          </motion.p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="mx-auto mt-10 max-w-2xl"
        >
          <Dropzone
            onFilesAccepted={handleFiles}
            accept={{ "application/pdf": [".pdf"] }}
            title="Drop a PDF here to start editing"
            subtitle="or click to browse — your file never leaves your device"
          />
        </motion.div>

        <div className="mx-auto mt-10 grid max-w-3xl grid-cols-1 gap-4 sm:grid-cols-3">
          {FEATURES.map((f) => (
            <Card key={f.title} className="flex items-start gap-3 p-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-royal-gradient text-gold-300">
                {f.icon}
              </span>
              <div>
                <p className="text-sm font-semibold text-royal-900 dark:text-white">
                  {f.title}
                </p>
                <p className="mt-0.5 text-xs text-royal-500 dark:text-royal-300">
                  {f.text}
                </p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-royal-900 dark:text-white">
              All Tools
            </h2>
            <p className="mt-1 text-sm text-royal-500 dark:text-royal-300">
              Everything you need to manage your PDF and image files.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {TOOLS.map((tool) => (
            <ToolCard key={tool.href} {...tool} />
          ))}
        </div>
      </section>
    </div>
  );
}
