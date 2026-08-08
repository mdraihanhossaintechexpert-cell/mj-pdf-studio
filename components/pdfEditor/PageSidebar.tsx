"use client";

type Props = {
  selectedPage: number;
  setSelectedPage: React.Dispatch<React.SetStateAction<number>>;
};

export default function PageSidebar({
  selectedPage,
  setSelectedPage,
}: Props) {
  return (
    <div className="w-56 bg-slate-800 p-4">
      <h3 className="text-white mb-4 font-bold">Pages</h3>

      {[1, 2, 3].map((page) => (
        <button
          key={page}
          onClick={() => setSelectedPage(page)}
          className={`block w-full p-3 mb-2 rounded ${
            selectedPage === page
              ? "bg-blue-500 text-white"
              : "bg-slate-700 text-gray-200"
          }`}
        >
          Page {page}
        </button>
      ))}
    </div>
  );
}