import { EditorProvider } from "@/context/EditorContext";

export default function EditorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <EditorProvider>{children}</EditorProvider>;
}
