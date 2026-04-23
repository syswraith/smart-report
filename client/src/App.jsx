import { useState } from "react";

function App() {
  const [file, setFile] = useState(null);
  const [extracted, setExtracted] = useState(null);
  const [confirmed, setConfirmed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;

    setLoading(true);
    setError("");
    setConfirmed(false);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("http://localhost:5000/api/ocr", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Server error");
      }

      const data = await res.json();
      setExtracted(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (confirmed && extracted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 p-6">
        <div className="bg-white shadow-lg rounded-2xl p-6 w-full max-w-lg">
          <h2 className="text-xl font-bold mb-4">Final Report</h2>
          <p><strong>Name:</strong> {extracted.name}</p>
          <p><strong>Date:</strong> {extracted.date}</p>
          <p><strong>Doctor:</strong> {extracted.doctor}</p>
          <p><strong>Diagnosis:</strong> {extracted.diagnosis}</p>
          <p><strong>Other Remarks:</strong> {extracted.otherRemarks}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-6">
      <div className="bg-white shadow-lg rounded-2xl p-6 w-full max-w-lg">
        <h1 className="text-2xl font-bold mb-6">Medical Report OCR</h1>

        {!extracted && (
          <form onSubmit={handleUpload} className="space-y-4">
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setFile(e.target.files[0])}
              className="block w-full text-sm text-gray-500
                         file:mr-4 file:py-2 file:px-4
                         file:rounded-full file:border-0
                         file:text-sm file:font-semibold
                         file:bg-blue-50 file:text-blue-700
                         hover:file:bg-blue-100"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-xl hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? "Processing..." : "Upload & Extract"}
            </button>
          </form>
        )}

        {error && <p className="text-red-600 mt-4">{error}</p>}

        {extracted && !confirmed && (
          <div className="mt-6 space-y-4">
            <h2 className="text-lg font-semibold">Confirm Extracted Data</h2>
            <div className="space-y-2">
              <label className="block">
                Name:
                <input
                  type="text"
                  value={extracted.name}
                  onChange={(e) =>
                    setExtracted({ ...extracted, name: e.target.value })
                  }
                  className="w-full border rounded-lg p-2 mt-1"
                />
              </label>
              <label className="block">
                Date:
                <input
                  type="text"
                  value={extracted.date}
                  onChange={(e) =>
                    setExtracted({ ...extracted, date: e.target.value })
                  }
                  className="w-full border rounded-lg p-2 mt-1"
                />
              </label>
              <label className="block">
                Doctor:
                <input
                  type="text"
                  value={extracted.doctor}
                  onChange={(e) =>
                    setExtracted({ ...extracted, doctor: e.target.value })
                  }
                  className="w-full border rounded-lg p-2 mt-1"
                />
              </label>
              <label className="block">
                Diagnosis:
                <textarea
                  value={extracted.diagnosis}
                  onChange={(e) =>
                    setExtracted({ ...extracted, diagnosis: e.target.value })
                  }
                  className="w-full h-28 border rounded-lg p-2 mt-1 overflow-y-scroll"
                />
              </label>
              <label className="block">
                Other Remarks:
                <textarea
                  value={extracted.otherRemarks || ""}
                  onChange={(e) =>
                    setExtracted({ ...extracted, otherRemarks: e.target.value })
                  }
                  className="w-full h-24 border rounded-lg p-2 mt-1"
                  placeholder="Add any extra notes here..."
                />
              </label>
            </div>
            <button
              onClick={() => setConfirmed(true)}
              className="w-full bg-green-600 text-white py-2 px-4 rounded-xl hover:bg-green-700"
            >
              Confirm
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;

