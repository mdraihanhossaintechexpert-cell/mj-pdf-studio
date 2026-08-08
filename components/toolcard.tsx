type Tool = {
  title: string;
  desc: string;
  color: string;
};

export default function ToolCard({ tool }: { tool: Tool }) {
  return (
    <div
      className={`bg-gradient-to-r ${tool.color} rounded-2xl p-6 shadow-xl hover:scale-105 transition duration-300`}
    >
      <h3 className="text-2xl font-bold text-white">
        {tool.title}
      </h3>

      <p className="text-white mt-3">
        {tool.desc}
      </p>

      <button className="mt-6 bg-white text-black px-5 py-2 rounded-lg font-semibold hover:bg-gray-200">
        Open Tool
      </button>
    </div>
  );
}