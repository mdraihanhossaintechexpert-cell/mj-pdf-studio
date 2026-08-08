"use client";

type Props = {
  text: string;
  x: number;
  y: number;
};

export default function TextEditor({
  text,
  x,
  y,
}: Props) {
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        color: "red",
        fontSize: "24px",
        fontWeight: "bold",
        pointerEvents: "none",
      }}
    >
      {text}
    </div>
  );
}