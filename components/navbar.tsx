export default function Navbar() {
  return (
    <header className="bg-blue-950 border-b border-blue-700">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">

        <div>
          <h1 className="text-2xl font-bold text-yellow-400">
            MJ DIGITAL SERVICE
          </h1>

          <p className="text-sm text-gray-300">
            Premium PDF & Image Toolkit
          </p>
        </div>

        <div className="text-right">
          <h2 className="text-lg font-bold text-white">
            MJ PDF Studio
          </h2>

          <p className="text-xs text-gray-400">
            Version 1.0
          </p>
        </div>

      </div>
    </header>
  );
}